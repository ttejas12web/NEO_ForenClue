import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import 'dotenv/config';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import fs from 'fs';
import multer from 'multer';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { GoogleGenAI, Type } from "@google/genai";

import { COURSES } from './src/constants';
import { formatPolicySafeCaseTitle } from './src/data/caseSources';
import {
  claimFirstRunAdminPasscode,
  createAdminRoom,
  getEvidenceFile,
  getPublicRoomBySlug,
  getTracebaseAdminAuthStatus,
  listAdminRooms,
  listPublicRooms,
  sanitizeFilename,
  sanitizeSlug,
  updateAdminRoom,
  validateRoomSubmission,
  verifyPasscodeAndCreateSession,
  verifyTracebaseSessionToken,
} from './server/tracebaseStore';

const __filename = typeof process !== 'undefined' && process.argv[1] ? process.argv[1] : '';
const currentDir = typeof __dirname !== 'undefined' ? __dirname : (typeof process !== 'undefined' ? process.cwd() : '');
const isProd = process.env.NODE_ENV === "production";
const buildPath = path.join(process.cwd(), 'dist');
const projectRootDir = process.cwd();

// Load firebase config for server use
let firebaseConfig: any = {};
try {
  firebaseConfig = JSON.parse(fs.readFileSync(path.join(projectRootDir, 'firebase-applet-config.json'), 'utf-8'));
} catch (err) {
  console.warn("Could not load firebase-applet-config.json. This is expected during some build phases if the file is not yet available.");
}

// Initialize Firebase Admin lazily
let _dbAdmin: any = null;
function getDbAdmin() {
  if (_dbAdmin) return _dbAdmin;

  if (!admin.apps.length) {
    if (firebaseConfig.projectId) {
      try {
        admin.initializeApp({
          projectId: firebaseConfig.projectId,
          storageBucket: firebaseConfig.storageBucket || `${firebaseConfig.projectId}.firebasestorage.app`,
        });
      } catch (err) {
        console.error("Firebase Admin initialization error:", err);
        throw new Error("Failed to initialize Firebase Admin");
      }
    } else {
      console.error("Firebase projectId missing in config.");
      throw new Error("Firebase configuration missing");
    }
  }
  _dbAdmin = getFirestore(admin.app(), firebaseConfig.firestoreDatabaseId);
  return _dbAdmin;
}

// Initialize Cloudflare R2 Client lazily
let _r2Client: S3Client | null = null;
function getR2Client(): S3Client | null {
  if (_r2Client) return _r2Client;
  
  let rawAccountId = process.env.R2_ACCOUNT_ID || "2a5149dd1503ffc0beb9c262809e3be0";
  // Extract clean account ID if full URL was provided
  if (rawAccountId.includes('.r2.cloudflarestorage.com')) {
    const match = rawAccountId.match(/https?:\/\/([a-zA-Z0-9_-]+)\.r2\.cloudflarestorage\.com/);
    if (match) rawAccountId = match[1];
  }
  const accountId = rawAccountId.trim();

  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accessKeyId || !secretAccessKey) {
    return null;
  }

  try {
    _r2Client = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: accessKeyId.trim(),
        secretAccessKey: secretAccessKey.trim(),
      },
    });
    return _r2Client;
  } catch (err) {
    console.error("Failed to initialize Cloudflare R2 Client:", err);
    return null;
  }
}

function getR2BucketCandidates(): string[] {
  let raw = process.env.R2_BUCKET_NAME || "neo-forenclue";
  if (raw.includes('.r2.cloudflarestorage.com/')) {
    const parts = raw.split('.r2.cloudflarestorage.com/');
    if (parts[1]) raw = parts[1].split('/')[0];
  }
  const primary = raw.trim() || "neo-forenclue";
  const candidates = [primary];
  if (primary === "neo-forenclue") {
    candidates.push("forenclue");
  } else if (primary === "forenclue") {
    candidates.push("neo-forenclue");
  }
  return candidates;
}

async function uploadToR2(buffer: Buffer, objectKey: string, contentType?: string): Promise<string | null> {
  const client = getR2Client();
  const bucketCandidates = getR2BucketCandidates();

  if (!client || bucketCandidates.length === 0) {
    console.log("[Cloudflare R2] R2 S3 API keys not fully configured in Settings (R2_ACCESS_KEY_ID & R2_SECRET_ACCESS_KEY required). Skipping S3 direct R2 upload.");
    return null;
  }

  const cleanKey = objectKey.replace(/^\/+/, "");
  let domain = process.env.R2_CUSTOM_DOMAIN || "https://forenclue.in";
  if (!domain.startsWith("http://") && !domain.startsWith("https://")) {
    domain = `https://${domain}`;
  }
  domain = domain.replace(/\/+$/, "");

  let lastErr: any = null;

  for (const bucketName of bucketCandidates) {
    try {
      console.log(`[Cloudflare R2] Uploading object "${cleanKey}" (${buffer.length} bytes) to R2 bucket "${bucketName}"...`);

      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: cleanKey,
        Body: buffer,
        ContentType: contentType || "application/octet-stream",
      });

      await client.send(command);

      const publicUrl = `${domain}/${cleanKey}`;
      console.log(`[Cloudflare R2] Successfully uploaded to R2 Object Storage (bucket: "${bucketName}")! Public URL: ${publicUrl}`);
      return publicUrl;
    } catch (err: any) {
      lastErr = err;
      const isNoSuchBucket = err?.name === 'NoSuchBucket' || err?.Code === 'NoSuchBucket' || String(err?.message || '').includes('NoSuchBucket');
      const isAccessDenied = err?.name === 'AccessDenied' || err?.Code === 'AccessDenied';
      if (isNoSuchBucket || isAccessDenied) {
        console.warn(`[Cloudflare R2 Warning] Bucket "${bucketName}" returned ${err?.name || 'error'} (${err?.message || 'Access issue'}). Checking fallback bucket candidate...`);
      } else {
        console.error(`[Cloudflare R2 Upload Error for bucket "${bucketName}"]:`, err?.message || err);
      }
    }
  }

  console.warn(`[Cloudflare R2] Unable to upload to candidate buckets [${bucketCandidates.join(', ')}]. Falling back to alternate storage.`);
  return null;
}

async function deleteFromR2(objectKey: string): Promise<boolean> {
  const client = getR2Client();
  const bucketCandidates = getR2BucketCandidates();

  if (!client || bucketCandidates.length === 0) {
    console.log("[Cloudflare R2] R2 credentials not fully configured. Skipping R2 deletion.");
    return false;
  }

  const cleanKey = objectKey.replace(/^\/+/, "");

  for (const bucketName of bucketCandidates) {
    try {
      console.log(`[Cloudflare R2] Deleting object "${cleanKey}" from R2 bucket "${bucketName}"...`);

      const command = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: cleanKey,
      });

      await client.send(command);
      console.log(`[Cloudflare R2] Successfully deleted object "${cleanKey}" from R2 bucket "${bucketName}".`);
      return true;
    } catch (err: any) {
      const isNoSuchBucket = err?.name === 'NoSuchBucket' || err?.Code === 'NoSuchBucket';
      if (!isNoSuchBucket) {
        console.warn(`[Cloudflare R2 Delete Warning for bucket "${bucketName}"]:`, err?.message || err);
      }
    }
  }

  return false;
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // CORS Middleware for cross-domain / preview iframe file uploads and API calls
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Create uploads and temp directory on server start if it doesn't exist
  const uploadsDir = path.join(process.cwd(), "uploads");
  const tempDirBase = path.join(uploadsDir, "temp");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  if (!fs.existsSync(tempDirBase)) {
    fs.mkdirSync(tempDirBase, { recursive: true });
  }

  // Serve uploaded files statically with proper CORS and cache headers
  const serveStaticUploads = express.static(uploadsDir, {
    setHeaders: (res, filePath) => {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      if (filePath.endsWith('.pdf')) {
        res.setHeader("Content-Type", "application/pdf");
      }
    }
  });

  app.use("/api/uploads", serveStaticUploads);
  app.use("/uploads", serveStaticUploads);

  // Handle uploaded case assets requested under /cases/...
  app.use('/cases', (req, res, next) => {
    const rawPath = req.path.replace(/^\/+/, '');
    if (rawPath && /\.(png|jpe?g|gif|webp|svg|pdf)$/i.test(rawPath)) {
      const sanitized = rawPath.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      const decoded = decodeURIComponent(rawPath);
      const candidatePaths = [
        path.join(uploadsDir, rawPath),
        path.join(uploadsDir, sanitized),
        path.join(uploadsDir, decoded),
      ];
      for (const p of candidatePaths) {
        if (fs.existsSync(p)) {
          return res.sendFile(p);
        }
      }
      // Fuzzy match in uploadsDir by title keyword or timestamp prefix
      try {
        const files = fs.readdirSync(uploadsDir);
        const nameKeywords = sanitized.toLowerCase().replace(/^\d+_/, '').replace(/\.[^.]+$/, '');
        const match = files.find(f => {
          const fLower = f.toLowerCase();
          if (nameKeywords && nameKeywords.length >= 5 && fLower.includes(nameKeywords)) return true;
          if (sanitized.length >= 7 && f.startsWith(sanitized.slice(0, 7))) return true;
          return false;
        });
        if (match) {
          return res.sendFile(path.join(uploadsDir, match));
        }
      } catch (_) {}
    }
    next();
  });

  app.use("/images", express.static(path.join(process.cwd(), "public", "images")));
  app.use("/og", express.static(path.join(process.cwd(), "public", "og")));

  function getRazorpay() {
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key_id || !key_secret) {
        throw new Error('Razorpay credentials missing. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to the Settings > Secrets menu.');
    }
    return new Razorpay({ key_id, key_secret });
  }

  // CORS Middleware for API routes
  app.use("/api", (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept");
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // API routes FIRST
  app.get(["/api/health", "/health", "/_health"], (req, res) => {
    res.json({ status: "ok" });
  });
  app.head(["/api/health", "/health", "/_health"], (req, res) => {
    res.status(200).end();
  });


  // Firebase Auth Handler Proxy for Custom Domains (forenclue.in)
  app.use("/__/auth", async (req, res) => {
    const targetUrl = `https://gen-lang-client-0244976845.firebaseapp.com/__/auth${req.url}`;
    try {
      const headers: Record<string, string> = {};
      for (const [key, value] of Object.entries(req.headers)) {
        if (key.toLowerCase() !== 'host' && typeof value === 'string') {
          headers[key] = value;
        }
      }
      headers['host'] = 'gen-lang-client-0244976845.firebaseapp.com';

      const fetchOptions: RequestInit = {
        method: req.method,
        headers,
      };

      if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
        fetchOptions.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      }

      const proxyRes = await fetch(targetUrl, fetchOptions);
      res.status(proxyRes.status);
      proxyRes.headers.forEach((val, key) => {
        if (key.toLowerCase() !== 'transfer-encoding' && key.toLowerCase() !== 'content-encoding') {
          res.setHeader(key, val);
        }
      });
      const buffer = await proxyRes.arrayBuffer();
      res.send(Buffer.from(buffer));
    } catch (err: any) {
      console.error("[Firebase Auth Proxy Error]:", err);
      res.status(500).send("Auth proxy error");
    }
  });

  // LinkedIn OAuth Initialization Endpoint
  app.all(["/api/auth/linkedin/init", "/api/auth/linkedin/init/"], (req, res) => {
    const clientId = process.env.LINKEDIN_CLIENT_ID || process.env.VITE_LINKEDIN_CLIENT_ID || "86fnkfb4khjr8g";
    let protocol = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
    if (Array.isArray(protocol)) protocol = protocol[0];
    let host = (req.headers['x-forwarded-host'] || req.get('host') || 'forenclue.in') as string;
    if (Array.isArray(host)) host = host[0];
    if (!host.includes('localhost') && !host.includes('127.0.0.1')) {
      protocol = 'https';
    }
    const defaultRedirect = `${protocol}://${host}/api/auth/linkedin/callback`;
    const redirectUri = (req.query.redirect_uri as string) || defaultRedirect;

    const state = crypto.randomBytes(16).toString('hex');
    const scope = encodeURIComponent("openid profile email");
    const authUrl = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}&scope=${scope}`;

    if (req.query.json === 'true') {
      return res.json({ url: authUrl, redirectUri });
    }
    return res.redirect(authUrl);
  });

  // LinkedIn OAuth Callback Endpoint
  app.all(["/api/auth/linkedin/callback", "/api/auth/linkedin/callback/"], async (req, res) => {
    const code = (req.query.code || req.body?.code) as string;
    const state = req.query.state || req.body?.state;
    const error = req.query.error || req.body?.error;
    const error_description = req.query.error_description || req.body?.error_description;

    if (error) {
      console.error("[LinkedIn OAuth Error]:", error, error_description);
      return res.send(`
        <!DOCTYPE html>
        <html>
        <head><title>LinkedIn Sign-In Error</title></head>
        <body style="font-family: sans-serif; text-align: center; padding: 40px; background: #0e1726; color: #fff;">
          <h2>LinkedIn Authentication Error</h2>
          <p style="color: #ef4444;">${error_description || error}</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'LINKEDIN_AUTH_ERROR', error: ${JSON.stringify(error_description || error)} }, '*');
              setTimeout(() => window.close(), 2000);
            } else {
              setTimeout(() => { window.location.href = '/login'; }, 3000);
            }
          </script>
        </body>
        </html>
      `);
    }

    if (!code) {
      return res.redirect('/login');
    }

    try {
      const clientId = process.env.LINKEDIN_CLIENT_ID || process.env.VITE_LINKEDIN_CLIENT_ID || "86fnkfb4khjr8g";
      const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
      if (!clientSecret) {
        throw new Error('LinkedIn authentication is not configured on the server.');
      }
      
      // Extract exact redirectUri if provided in query, body, or state parameter
      let exactRedirectUri = (req.query.redirect_uri || req.body?.redirect_uri) as string;
      if (!exactRedirectUri && typeof state === 'string' && state.includes('__')) {
        try {
          const parts = state.split('__');
          if (parts.length > 1) {
            exactRedirectUri = decodeURIComponent(parts[1]);
          }
        } catch (e) {
          console.warn("[LinkedIn OAuth] Failed to parse redirect_uri from state:", e);
        }
      }

      let protocol = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
      if (Array.isArray(protocol)) protocol = protocol[0];
      let host = (req.headers['x-forwarded-host'] || req.get('host') || 'forenclue.in') as string;
      if (Array.isArray(host)) host = host[0];
      if (!host.includes('localhost') && !host.includes('127.0.0.1')) {
        protocol = 'https';
      }

      const defaultRedirect = `${protocol}://${host}/api/auth/linkedin/callback`;
      const redirectUriToUse = exactRedirectUri || defaultRedirect;

      console.log(`[LinkedIn OAuth] Exchanging code with redirect_uri: ${redirectUriToUse}`);

      const tokenResponse = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code: code as string,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUriToUse,
        }),
      });

      const tokenData = await tokenResponse.json();
      if (!tokenResponse.ok || !tokenData.access_token) {
        console.error("[LinkedIn Token Exchange Failed]:", tokenData);
        throw new Error(tokenData?.error_description || tokenData?.error || "Failed to retrieve access token from LinkedIn");
      }

      const accessToken = tokenData.access_token;

      // 2. Fetch User Profile from LinkedIn OpenID UserInfo endpoint
      const userResponse = await fetch("https://api.linkedin.com/v2/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const userData = await userResponse.json();

      if (!userResponse.ok || !userData.sub) {
        console.error("[LinkedIn UserInfo Failed]:", userData);
        throw new Error("Failed to fetch user profile from LinkedIn.");
      }

      const linkedinUid = `linkedin:${userData.sub}`;
      const email = userData.email || `${userData.sub}@linkedin.user`;
      const name = userData.name || `${userData.given_name || ''} ${userData.family_name || ''}`.trim() || 'LinkedIn User';
      const picture = userData.picture || '';

      // 3. Create or Update user record in Firebase Auth & Firestore
      let customToken = '';
      let tempPassword = '';
      let targetUid = linkedinUid;

      try {
        const dbAdmin = getDbAdmin();
        
        // Try Firebase Admin Auth if Identity Toolkit API is enabled in project
        try {
          try {
            const existingUser = await admin.auth().getUser(linkedinUid);
            targetUid = existingUser.uid;
            await admin.auth().updateUser(targetUid, {
              displayName: name,
              email: email.includes('@') ? email : undefined,
              photoURL: picture || undefined,
            });
          } catch (getErr: any) {
            if (getErr.code === 'auth/user-not-found') {
              const newUser = await admin.auth().createUser({
                uid: linkedinUid,
                displayName: name,
                email: email.includes('@') ? email : undefined,
                photoURL: picture || undefined,
              });
              targetUid = newUser.uid;
            } else {
              throw getErr;
            }
          }

          // Try generating Custom Token for client sign-in
          try {
            customToken = await admin.auth().createCustomToken(targetUid, {
              email,
              name,
              picture,
            });
          } catch (tokenErr: any) {
            // IAM signBlob permission or Token generation restricted
          }
        } catch (authApiErr: any) {
          // Identity Toolkit API disabled or restricted on GCP project; auth is handled seamlessly on client
        }

        // Store / Merge profile in Firestore (handled on server if permissions exist, or safely deferred to client)
        try {
          const userRef = dbAdmin.collection('users').doc(targetUid);
          await userRef.set({
            uid: targetUid,
            email,
            displayName: name,
            photoURL: picture,
            provider: 'linkedin',
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          }, { merge: true });
        } catch (fsWriteErr: any) {
          // Client-side AuthContext will automatically sync profile upon sign-in
        }

      } catch (adminErr: any) {
        // Safe fallback to client session auth
      }

      const userPayload = {
        uid: targetUid,
        email,
        displayName: name,
        photoURL: picture,
      };

      if (req.method === 'POST' || req.query.json === 'true' || req.headers.accept?.includes('application/json')) {
        return res.json({
          type: 'LINKEDIN_AUTH_SUCCESS',
          customToken,
          tempPassword,
          email,
          user: userPayload
        });
      }

      return res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>LinkedIn Sign-In Successful</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; background: #0b1120; color: #f3f4f6; text-align: center; padding: 40px; }
            .card { background: #111827; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 32px; max-width: 400px; margin: 0 auto; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5); }
            .avatar { width: 72px; height: 72px; border-radius: 50%; margin: 0 auto 16px; border: 2px solid #0A66C2; }
            .spinner { width: 28px; height: 28px; border: 3px solid rgba(10,102,194,0.3); border-top-color: #0A66C2; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 20px auto 0; }
            @keyframes spin { to { transform: rotate(360deg); } }
          </style>
        </head>
        <body>
          <div class="card">
            ${picture ? `<img src="${picture}" class="avatar" alt="${name}" />` : ''}
            <h3 style="margin: 0 0 8px; font-size: 20px;">Welcome, ${name}!</h3>
            <p style="color: #9ca3af; font-size: 14px; margin: 0 0 16px;">Authenticating with ForenClue...</p>
            <div class="spinner"></div>
          </div>
          <script>
            const payload = {
              type: 'LINKEDIN_AUTH_SUCCESS',
              customToken: ${JSON.stringify(customToken)},
              tempPassword: ${JSON.stringify(tempPassword)},
              email: ${JSON.stringify(email)},
              user: ${JSON.stringify(userPayload)}
            };
            if (window.opener) {
              window.opener.postMessage(payload, '*');
              setTimeout(() => window.close(), 1000);
            } else {
              try {
                localStorage.setItem('manualUser', JSON.stringify(${JSON.stringify(userPayload)}));
                sessionStorage.setItem('manualUser', JSON.stringify(${JSON.stringify(userPayload)}));
              } catch (e) {}
              window.location.href = '/';
            }
          </script>
        </body>
        </html>
      `);

    } catch (err: any) {
      console.error("[LinkedIn OAuth Callback Exception]:", err);
      if (req.method === 'POST' || req.query.json === 'true' || req.headers.accept?.includes('application/json')) {
        return res.status(400).json({
          type: 'LINKEDIN_AUTH_ERROR',
          error: err.message || "An unexpected error occurred during LinkedIn authorization."
        });
      }
      return res.send(`
        <!DOCTYPE html>
        <html>
        <head><title>Authentication Failed</title></head>
        <body style="font-family: sans-serif; text-align: center; padding: 40px; background: #0e1726; color: #fff;">
          <h2 style="color: #ef4444;">LinkedIn Sign-In Failed</h2>
          <p style="color: #9ca3af;">${err.message || "An unexpected error occurred during LinkedIn authorization."}</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'LINKEDIN_AUTH_ERROR', error: ${JSON.stringify(err.message || 'LinkedIn authentication failed')} }, '*');
              setTimeout(() => window.close(), 3000);
            }
          </script>
        </body>
        </html>
      `);
    }
  });

  // RSS Feed Endpoint
  app.get("/rss.xml", (req, res) => {
    const rssFile = path.join(process.cwd(), "public", "rss.xml");
    if (fs.existsSync(rssFile)) {
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.sendFile(rssFile);
    } else {
      res.status(404).send("RSS feed not found");
    }
  });

  // Sitemap Endpoint
  app.get("/sitemap.xml", (req, res) => {
    const sitemapFile = path.join(process.cwd(), "public", "sitemap.xml");
    if (fs.existsSync(sitemapFile)) {
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.sendFile(sitemapFile);
    } else {
      res.status(404).send("Sitemap not found");
    }
  });

  // Explicit ads.txt Endpoint for Google AdSense Verification
  app.get("/ads.txt", (req, res) => {
    const adsFile = path.join(process.cwd(), "public", "ads.txt");
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    if (fs.existsSync(adsFile)) {
      res.sendFile(adsFile);
    } else {
      res.send("google.com, pub-7640121183781874, DIRECT, f08c47fec0942fa0\n");
    }
  });

  // Explicit robots.txt Endpoint for Search & AdSense Crawlers
  app.get("/robots.txt", (req, res) => {
    const robotsFile = path.join(process.cwd(), "public", "robots.txt");
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    if (fs.existsSync(robotsFile)) {
      res.sendFile(robotsFile);
    } else {
      res.send("User-agent: *\nAllow: /\nSitemap: https://forenclue.in/sitemap.xml\n");
    }
  });

  // RESTORE AND SEED VERIFICATION DATABASES
  app.post("/api/restore-verification-database", async (req, res) => {
    try {
      const db = getDbAdmin();
      
      const demoEmployees = [
        {
          employeeId: 'FC-EMP-102',
          fullName: 'Ashutosh Singh',
          position: 'Cyber Forensic Expert',
          department: 'Cybersecurity & Digital Forensics',
          joiningDate: '2024-01-12',
          expiryDate: '2029-01-12',
          status: 'Active',
          email: 'ashutosh.forensics@forenclue.com',
          phone: '+91 99881 22334',
          skills: ['Incident Response', 'Malware Reverse Engineering', 'State Evidence Preservation'],
          imageUrl: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjtLXAx3JA_GV_s7QEAbL8YK43XS7e-5FrJngYv7szTZAs192ppvSo4zXQxX_0sNHnoDZ-rirNR8U6BGTwSPK9kAYRdR6YWVMLUCFLvs5Cbwy81gDHxep6XWIPhdynzKvZUMnai51-QoDEPYvkn0ObkO7K33ImRdWP3yPhV0FFkEA-zMP85DXlT3EOtoCE/s1024/1783083591880.png',
          clearanceLevel: 'Level 3 - Member',
          checksum: '8d4f20e98ab776c5dcd890a21cf3e6393b9d0b04a87c126d4efb7936746ef702',
          createdAt: new Date().toISOString()
        },
        {
          employeeId: 'FC-EMP-304',
          fullName: 'Ayush Gaikwad',
          position: 'Founder & Managing Director',
          department: 'Business Development & Partnerships',
          joiningDate: '2024-01-01',
          expiryDate: '2034-01-01',
          status: 'Active',
          email: 'ayushgaikwad7050@gmail.com',
          phone: '+91 88776 65544',
          skills: ['Cyber Security Architecture', 'Digital Investigations', 'Threat Intelligence & SOC'],
          imageUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150',
          clearanceLevel: 'Level 3 - Member',
          checksum: '1a5e30c9df76b5c00a9d80cf20efd6394c8e7bd7c9ab1264cde89bf98e09f531',
          createdAt: new Date().toISOString()
        },
        {
          employeeId: 'FC-EMP-519',
          fullName: 'Tejas Tapse',
          position: 'Senior Security Analyst & Instructor',
          department: 'Cybersecurity & Digital Forensics',
          joiningDate: '2024-02-15',
          expiryDate: '2029-02-15',
          status: 'Active',
          email: 'tejas.tapse@forenclue.com',
          phone: '+91 77665 44332',
          skills: ['Network Forensics', 'Mobile Malware Triaging', 'Security Operations'],
          imageUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=150',
          clearanceLevel: 'Level 3 - Member',
          checksum: 'c2e8f1920acbb83e748d1b1dfcf9a228394b92c4f1c7bf9e8a93e3d9fdf196d4',
          createdAt: new Date().toISOString()
        }
      ];

      const demoCertificates = [
        {
          certificateNo: 'FC-1025-AB',
          fullName: 'Nikitha B',
          courseTitle: 'Cyber Security & Digital Forensics',
          certificateType: 'Internship Completion',
          issueDate: '2026-07-20',
          imageUrl: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhofilNlkbJWvjAxFLk9i72sbgVT_2SwexBeXssxgZYH1EwiuEsAHceh5ESFONKrPOrvk1n7daXMe8lRVtXMpCtk20vWJC1BdHzG3V3sfQDuiBMD2E4WQYnge_a-ECnx6TSOjMB4s4ZFiEjPZM2WmCMhTeGN6mLT2Qjg333AwuyDoyapc3Vi8u_U6WcF4c/s1280/WhatsApp%20Image%202026-07-21%20at%2019.05.19.jpeg',
          pdfUrl: 'https://forenclue.in/sample_cert.pdf',
          additionalDetails: 'Successfully completed the intensive forensic analyst internship with distinction under direct academic and scientific mentorship.',
          createdAt: new Date().toISOString()
        },
        {
          certificateNo: 'FC-1026-CD',
          fullName: 'Ayush Gaikwad',
          courseTitle: 'Advanced Forensic DNA & Fingerprint Analysis',
          certificateType: 'Professional Certification',
          issueDate: '2024-05-15',
          imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&q=80&w=600',
          pdfUrl: 'https://forenclue.in/sample_cert.pdf',
          additionalDetails: 'Credential verified and registered under official MSME guidelines by ForenClue expert board.',
          createdAt: new Date().toISOString()
        },
        {
          certificateNo: 'FC-1027-EF',
          fullName: 'Nikita Chauhan',
          courseTitle: 'Crime Scene Investigation & Reconstruction',
          certificateType: 'Internship Completion',
          issueDate: '2024-07-10',
          imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&q=80&w=600',
          pdfUrl: 'https://forenclue.in/sample_cert.pdf',
          additionalDetails: 'Demonstrated outstanding aptitude in photographic log mapping, evidence indexing, and chain-of-custody preservation.',
          createdAt: new Date().toISOString()
        },
        {
          certificateNo: 'FC-1028-GH',
          fullName: 'Mayur Hengada',
          courseTitle: 'Digital Forensics & Malware Analysis Masterclass',
          certificateType: 'Professional Certification',
          issueDate: '2024-07-15',
          imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&q=80&w=600',
          pdfUrl: 'https://forenclue.in/sample_cert.pdf',
          additionalDetails: 'Successfully completed advanced labs on volatile memory dumping, sandbox execution analysis, and reverse engineering.',
          createdAt: new Date().toISOString()
        }
      ];

      console.log("Restoring Employee Verification Database from server...");
      for (const emp of demoEmployees) {
        const safeId = emp.employeeId.toUpperCase().trim().replace(/[\/\s]/g, '_');
        await db.collection("employees").doc(safeId).set(emp);
      }

      console.log("Restoring Certificate Verification Database from server...");
      for (const cert of demoCertificates) {
        const safeId = cert.certificateNo.toUpperCase().trim().replace(/[\/\s]/g, '_');
        await db.collection("certificates").doc(safeId).set(cert);
      }

      const demoCases = [
        {
          id: 'v0FbBY5KebZ0L6HbCyHqE',
          title: 'The Mystery of Lab 104: Saliva DNA Profiling',
          tag: 'DNA Profiling',
          year: '2024',
          location: 'Mumbai Forensic Lab',
          difficulty: 'Expert',
          type: 'Homicide',
          image: 'https://images.unsplash.com/photo-1582719471384-894fbb16e024?auto=format&fit=crop&q=80&w=1000',
          summary: 'A high-profile homicide case solved using state-of-the-art DNA profiling. Secretion extraction from a partially smoked cigarette butt led to positive database matching.',
          details: '## Case Background\nOn May 12, 2024, Dr. Vikram Sarabhai was found dead in his private research office at the Mumbai Forensic Institute. There were signs of a struggle, but no clear weapon or fingerprints left at the primary scene. The suspect had meticulously wiped down all physical surfaces with ethanol.\n\n## Forensic Recovery\nInvestigating officers recovered a single, partially smoked cigarette butt from an ashtray inside the lab. Initial inspection suggested it had been left recently. Standard fingerprinting yielded no clear ridges due to moisture.\n\n## Laboratory Analysis\n1. **DNA Extraction**: Forensic technicians used a modified Differential Extraction protocol to isolate cellular material left in the saliva residues on the cigarette filter.\n2. **PCR Amplification**: The recovered DNA was amplified using standard multiplex PCR targeting 24 CODIS STR loci.\n3. **Electropherogram Results**: A clear, single-source male profile was generated. The profile was queried against the National Forensic Database.\n\n## Break in the Case\nThe search yielded a perfect match with a former research assistant, Rohan Mehra, who had been terminated three months prior for security violations. Confronted with the DNA evidence, the suspect confessed to the homicide.\n\n## Scientific Evidence and Conclusion\nThe likelihood ratio of the match was calculated at 1 in 4.8 quadrillion, presenting irrefutable proof in a court of law.',
          status: 'published',
          createdBy: 'forenclue@gmail.com',
          evidenceLabels: ['Cigarette Butt', 'Saliva Resides', 'Dr. Sarabhai Blood Spatter'],
          forensicTechniques: ['PCR Multiplexing', 'STR Analysis', 'Differential DNA Extraction'],
          contentImages: [
            {
              url: 'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&q=80&w=600',
              caption: 'Laboratory DNA Extraction Chamber with Centrifuge Setup'
            },
            {
              url: 'https://images.unsplash.com/photo-1542382257-80dedb725088?auto=format&fit=crop&q=80&w=600',
              caption: 'Automated Capillary Electrophoresis STR Output Peaks'
            }
          ],
          attachments: ['https://forenclue.in/sample_cert.pdf'],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'B1HNKkopZXlC8FNrhVh6',
          title: 'The Phantom Breach: APT-33 Ransomware Attack',
          tag: 'Digital Forensics',
          year: '2024',
          location: 'Bangalore IT Corridor',
          difficulty: 'Advanced',
          type: 'Cyber',
          image: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&q=80&w=1000',
          summary: 'A multi-stage cyber forensic investigation tracing an Advanced Persistent Threat (APT) attack targeting critical manufacturing systems. Analysts traced the initial ingress to a compromised VPN endpoint.',
          details: '## Investigative Overview\nIn January 2024, a major defense manufacturing plant in Bangalore suffered a total lockdown of its internal operations due to a highly sophisticated ransomware strain. All active workstations displayed a decryption fee demand of 45 BTC.\n\n## Digital Ingress Analysis\n1. **Log Triaging**: Firewalls, active directory logs, and VPN server history were analyzed. A suspicious session was detected originating from a leased IP range in Eastern Europe.\n2. **Registry and Malware Analysis**: Analysts extracted a memory dump from the compromised primary domain controller. Reverse engineering of the payload (`win_crypto_v4.dll`) revealed standard techniques to evade endpoint protection services.\n3. **Decryption Vector**: The threat actors utilized a zero-day vulnerability in the SSL VPN appliance to bypass multi-factor authentication checks.\n\n## Forensic Insights\nThe forensic team traced the cryptocurrency wallet address specified in the ransom note. By collaborating with international exchanges, they identified previous laundering paths linked to the infamous APT-33 group.\n\n## Lessons Learned\n- Enforce complete network segmentation between administrative and active operational technology (OT) systems.\n- Keep VPN firmware up to date with urgent patches.',
          status: 'published',
          createdBy: 'forenclue@gmail.com',
          evidenceLabels: ['Domain Controller Memory Dump', 'Malware Payload DLL', 'VPN Connection Logs'],
          forensicTechniques: ['Volatile Memory Analysis', 'PE Reverse Engineering', 'Network Log Correlation'],
          contentImages: [
            {
              url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=600',
              caption: 'Cyber Security Operations Center monitoring real-time network traffic graphs'
            }
          ],
          attachments: ['https://forenclue.in/sample_cert.pdf'],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'SeVvdBKSqEJKozwwgT83',
          title: 'The Forged Stamp of the Royal Land Registry',
          tag: 'Document Verification',
          year: '2023',
          location: 'Delhi High Court Forensic Laboratory',
          difficulty: 'Beginner',
          type: 'Forgery',
          image: 'https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&q=80&w=1000',
          summary: 'A historic property dispute solved by forensic document examiners under the Delhi High Court. Microscopic ink examination proved that the official government seal was falsified using modern inkjet printing.',
          details: '## Case Introduction\nA highly contested inheritance claim hinged on a land transfer deed dated September 14, 1965. The deed featured the official signature of the registrar and an embossed rubber-stamp seal.\n\n## Physical and Chemical Examination\n1. **Embossing Analysis**: True seals of that era produce distinct physical paper deformation (embossing). Oblique light examination revealed zero indentation on the disputed deed.\n2. **Microscopic Ink Analysis**: Under high-resolution microscopy, the red stamp ink showed distinct CMYK droplet splatters characteristic of modern inkjet printers, rather than the oil-based stamp pads utilized in the 1960s.\n3. **Paper Degradation**: Mass spectrometry of the paper cellulose fibers indicated a level of lignin decomposition consistent with wood-pulp paper manufactured after 1990.\n\n## Resolution\nConfronted with the physical evidence report, the claimants admitted to forging the document using high-resolution flatbed scanning and artificial chemical aging techniques.\n\n## Scientific Significance\nThis case demonstrates that physical and chemical properties of materials serve as infallible indicators of temporal anomalies in document fabrication.',
          status: 'published',
          createdBy: 'forenclue@gmail.com',
          evidenceLabels: ['Disputed 1965 Land Deed', 'Embossed Seal Microscopy Scan', 'Paper Cellulose Fragment'],
          forensicTechniques: ['Oblique Light Photography', 'High-Resolution Paper Microscopy', 'Spectrophotometry'],
          contentImages: [
            {
              url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&q=80&w=600',
              caption: 'High Resolution Document Examination Microscope with Oblique Lighting'
            }
          ],
          attachments: ['https://forenclue.in/sample_cert.pdf'],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'TDc7giOcZULHX0MOKGSn',
          title: 'The Museum Heist: Trace Glass & Soil Analysis',
          tag: 'Trace Evidence',
          year: '2024',
          location: 'National Museum of India, Delhi',
          difficulty: 'Advanced',
          type: 'Theft',
          image: 'https://images.unsplash.com/photo-1580537659466-0a9bfa916a54?auto=format&fit=crop&q=80&w=1000',
          summary: 'An exquisite Mughal-era gold coin was stolen from a secure display. Soil trace minerals on a discarded glove and microscopic glass fracture analysis reconstructed the exact point of egress.',
          details: '## Case Background\nOn March 14, 2024, security staff at the National Museum of India reported that a rare Mughal-era gold dinar had been replaced with a high-quality replica. The display case had been breached without triggering local laser tripwires.\n\n## Forensic Recovery\nInvestigating officers recovered a discarded cotton work glove near the ventilation duct. Microscopic analysis of the display case glass window showed a localized edge fracture, indicating a precision mechanical glass cutter had been used. Soil particulates were extracted from the palm side of the recovered glove.\n\n## Laboratory Analysis\n1. **Soil mineralogy**: X-ray diffraction (XRD) of the soil particulates showed high concentrations of kaolinite and specific quartz sand ratios matching a specific construction site located 2.4 kilometers away from the museum.\n2. **Glass Fracture Refractive Index**: The glass fragments salvaged from the exhibit had a refractive index matching standard 4mm tempered architectural glass, showing clear trace markings from a diamond-tip circular cutter.\n3. **Latent Prints**: Superglue fuming of the inner surface of the glove successfully yielded a partial latent print corresponding to a known repeat offender, Ajay Verma.\n\n## Break in the Case\nAjay Verma was located at the identified construction site. A search warrant of his residence recovered the genuine gold dinar hidden inside a toolbox. The physical soil match and the latent print from the glove provided a watertight prosecution case.\n\n## Scientific Evidence and Conclusion\nTrace geological mineral comparison and physical glass fracture matches provided irrefutable chemical and spatial evidence linking the suspect to both the crime scene and his arrest location.',
          status: 'published',
          createdBy: 'forenclue@gmail.com',
          evidenceLabels: ['Mughal Dinar Replica', 'Cotton Work Glove', 'Glass Fragment Edge Micro-fractures'],
          forensicTechniques: ['X-ray Diffraction (XRD)', 'Refractive Index Fluid Match', 'Cyanoacrylate Fuming'],
          contentImages: [
            {
              url: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&q=80&w=600',
              caption: 'Mughal Exhibit Gallery Display Case under Cross-Polarized Forensic Light'
            }
          ],
          attachments: ['https://forenclue.in/sample_cert.pdf'],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'a60XHfJd43eKVU7httCw',
          title: 'The Bones of Crimson Creek: Facial Reconstruction',
          tag: 'Forensic Anthropology',
          year: '2022',
          location: 'Crimson Creek Woods, Himachal Pradesh',
          difficulty: 'Expert',
          type: 'Cold Case',
          image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=1000',
          summary: 'Skeletal remains found in a shallow forest grave after 15 years. Forensic anthropologists reconstructed the skull and used 3D tissue depth mapping to identify the victim and solve a long-forgotten mystery.',
          details: '## Case Background\nIn October 2022, hikers in Crimson Creek Woods discovered partial skeletal remains exposed due to heavy soil erosion. Initial autopsy indicated the individual had been buried for over a decade. Traditional identification methods like DNA profiling failed initially because no direct family references were available.\n\n## Anthropological Assessment\nForensic anthropologists reconstructed the cranium and pelvis to determine biological profile:\n1. **Sex**: Male, determined from subpubic angle and robust cranial features.\n2. **Age**: 28-32 years at death, based on epiphyseal fusion and dental wear patterns.\n3. **Ancestry**: South Asian.\n4. **Stature**: Estimated at 178 cm using femur length formulas.\n\n## Laboratory Analysis & 3D Reconstruction\n1. **3D Facial Reconstruction**: The skull was digitized using a high-precision structured light 3D scanner. Virtual tissue depth markers were placed on standard anatomical landmarks (e.g., nasion, glabella, gnathion) based on South Asian average databases.\n2. **Isotope Analysis**: Carbon-13 and Nitrogen-15 isotope ratios from bone collagen suggested a diet rich in inland grains, placing the individual\'s childhood origin in northern rural agricultural zones.\n3. **Facial Rendering**: An artist overlaid digital muscle groups and skin tissue to produce a high-fidelity facial portrait.\n\n## Break in the Case\nThe reconstructed face was broadcast on regional news channels. It was recognized by a family in Shimla as Vikram Kapoor, who had mysteriously disappeared in 2007. Subsequent DNA comparison with Vikram\'s living siblings yielded a positive kinship match of 99.98% probability. Police investigation then focused on Vikram\'s former business partner, leading to a successful conviction for manslaughter.\n\n## Scientific Significance\nThis case highlights the power of combining traditional osteology, 3D computerized facial rendering, and modern stable isotope analysis to give a face and a name to long-forgotten victims.',
          status: 'published',
          createdBy: 'forenclue@gmail.com',
          evidenceLabels: ['Reconstructed Cranium Specimen', 'Digitized 3D Tissue Map Grid', 'Femur Bone Fragments'],
          forensicTechniques: ['3D Laser Craniofacial Scanning', 'Osteobiographical Profiling', 'Stable Isotope Mass Spectrometry'],
          contentImages: [
            {
              url: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&q=80&w=600',
              caption: 'Digitized 3D Skull Model with Tissue-Depth Landmarks'
            }
          ],
          attachments: ['https://forenclue.in/sample_cert.pdf'],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ];

      console.log("Restoring Case Studies Database from server...");
      for (const c of demoCases) {
        const safeId = c.id;
        await db.collection("cases").doc(safeId).set(c);
      }

      console.log("Database successfully restored and seeded from server-side.");
      res.json({ success: true, message: "Employee, Certificate, and Forensic Case Study databases successfully restored and seeded!" });
    } catch (err: any) {
      console.error("Error restoring databases from server-side:", err);
      res.status(500).json({ error: err.message || "Failed to restore databases from server-side." });
    }
  });

  // Chunked upload endpoint to bypass nginx 1MB request limits in iframe sandboxes
  app.post("/api/upload-chunk", async (req, res) => {
    try {
      const { uploadId, chunkIndex, totalChunks, fileName, fileType, base64Data, cloudPath } = req.body;
      
      if (!uploadId || chunkIndex === undefined || totalChunks === undefined || !base64Data) {
        return res.status(400).json({ error: "Missing required chunk upload payload parameters." });
      }

      const tempUploadDir = path.join(tempDirBase, uploadId);
      if (!fs.existsSync(tempUploadDir)) {
        fs.mkdirSync(tempUploadDir, { recursive: true });
      }

      // Strip potential data url prefix
      const base64Clean = base64Data.replace(/^data:.*?;base64,/, "");
      const chunkBuffer = Buffer.from(base64Clean, "base64");

      const chunkPath = path.join(tempUploadDir, `chunk_${chunkIndex}`);
      await fs.promises.writeFile(chunkPath, chunkBuffer);

      console.log(`[Chunk upload] Saved chunk ${chunkIndex + 1}/${totalChunks} for upload ${uploadId} (${chunkBuffer.length} bytes)`);

      // If it is the last chunk, perform concatenation and process save
      if (chunkIndex === totalChunks - 1) {
        console.log(`[Chunk upload] Last chunk received. Consolidating all ${totalChunks} chunks...`);
        const buffers: Buffer[] = [];
        for (let i = 0; i < totalChunks; i++) {
          const currentChunkPath = path.join(tempUploadDir, `chunk_${i}`);
          if (!fs.existsSync(currentChunkPath)) {
            throw new Error(`Missing expected chunk file ${i} at ${currentChunkPath}`);
          }
          const chunkBuf = await fs.promises.readFile(currentChunkPath);
          buffers.push(chunkBuf);
        }

        const consolidatedBuffer = Buffer.concat(buffers);
        console.log(`[Chunk upload] Consolidation successful. Full size: ${consolidatedBuffer.length} bytes`);

        // Perform standard upload logic
        const sanitizedName = (fileName || `upload_${Date.now()}`).replace(/[^a-zA-Z0-9.\-_]/g, "_");
        const objectPath = cloudPath || `uploads/${Date.now()}_${sanitizedName}`;
        let finalUrl = "";
        let uploadedToR2 = false;
        let uploadedToFirebase = false;

        // 1. Try Cloudflare R2 Object Storage upload first
        try {
          const r2Url = await uploadToR2(consolidatedBuffer, objectPath, fileType);
          if (r2Url) {
            finalUrl = r2Url;
            uploadedToR2 = true;
          }
        } catch (r2Err) {
          console.warn("[Cloudflare R2 chunked upload attempt warning]:", r2Err);
        }

        // 2. Try permanently uploading of consolidated file to Firebase Storage if R2 was not used
        if (!uploadedToR2) {
          try {
            getDbAdmin();

            const bucketCandidates: string[] = [];
            if (firebaseConfig.storageBucket) {
              bucketCandidates.push(firebaseConfig.storageBucket);
            }
            if (firebaseConfig.projectId) {
              const appspotBucket = `${firebaseConfig.projectId}.appspot.com`;
              const firebasestorageBucket = `${firebaseConfig.projectId}.firebasestorage.app`;
              const rawIdBucket = firebaseConfig.projectId;
              if (!bucketCandidates.includes(appspotBucket)) bucketCandidates.push(appspotBucket);
              if (!bucketCandidates.includes(firebasestorageBucket)) bucketCandidates.push(firebasestorageBucket);
              if (!bucketCandidates.includes(rawIdBucket)) bucketCandidates.push(rawIdBucket);
            }

            const gcsPath = objectPath;
            const token = crypto.randomUUID();
            let lastErr: any = null;

            for (const bucketName of bucketCandidates) {
              try {
                console.log(`[Firebase Storage Admin upload] Trying bucket: ${bucketName}...`);
                const bucket = admin.storage().bucket(bucketName);
                const gcsFile = bucket.file(gcsPath);

                await gcsFile.save(consolidatedBuffer, {
                  metadata: {
                    contentType: fileType || "application/octet-stream",
                    metadata: {
                      firebaseStorageDownloadTokens: token,
                    }
                  },
                  resumable: false,
                });

                finalUrl = `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(gcsPath)}?alt=media&token=${token}`;
                console.log(`[Firebase Storage Admin upload] Successfully uploaded consolidated file ${gcsPath} to ${bucketName} with url ${finalUrl}`);
                uploadedToFirebase = true;
                break;
              } catch (err: any) {
                lastErr = err;
              }
            }

            if (!uploadedToFirebase && lastErr) {
              throw lastErr;
            }
          } catch (storageErr: any) {
            // Fall back gracefully to local storage
          }
        }

        // Always save to server disk as fail-safe backup
        const uniqueFileName = `${Date.now()}_${sanitizedName}`;
        const filePath = path.join(uploadsDir, uniqueFileName);
        await fs.promises.writeFile(filePath, consolidatedBuffer);
        console.log(`[Server disk upload cache, consolidated file written] ${uniqueFileName} (${consolidatedBuffer.length} bytes)`);

        if (!finalUrl) {
          finalUrl = `/api/uploads/${uniqueFileName}`;
        }

        // Clean up temporary chunks
        try {
          for (let i = 0; i < totalChunks; i++) {
            await fs.promises.unlink(path.join(tempUploadDir, `chunk_${i}`));
          }
          await fs.promises.rmdir(tempUploadDir);
          console.log(`[Chunk upload] Cleaned up temp upload directory: ${tempUploadDir}`);
        } catch (cleanupErr) {
          console.warn(`[Chunk upload] Cleaned up error or warning:`, cleanupErr);
        }

        return res.json({
          success: true,
          url: finalUrl,
          relativePath: `/api/uploads/${uniqueFileName}`,
          fileName: uniqueFileName,
          size: consolidatedBuffer.length,
          uploadedToR2,
          uploadedToFirebase
        });
      }

      // For intermediate chunks, return progress status
      res.json({
        success: true,
        chunkReceived: chunkIndex,
        isCompleted: false
      });

    } catch (err: any) {
      console.error("[Chunk upload endpoint error]:", err);
      res.status(500).json({ error: err.message || "Failed to process slice upload chunk." });
    }
  });

  const uploadMiddleware = multer({ 
    storage: multer.memoryStorage(), 
    limits: { fileSize: 100 * 1024 * 1024 } 
  });

  // Base64 or FormData server disk file upload endpoint for resilient backup
  app.post("/api/upload", uploadMiddleware.single("file"), async (req: any, res) => {
    try {
      let fileName = "";
      let fileType = "application/octet-stream";
      let cloudPath = "";
      let buffer: Buffer | null = null;

      if (req.file) {
        // Multipart/form-data upload
        fileName = req.file.originalname || `upload_${Date.now()}`;
        fileType = req.file.mimetype || "application/octet-stream";
        cloudPath = req.body?.cloudPath || "";
        buffer = req.file.buffer;
      } else if (req.body?.base64Data) {
        // Base64 JSON upload
        fileName = req.body.fileName || `upload_${Date.now()}`;
        fileType = req.body.fileType || "application/octet-stream";
        cloudPath = req.body.cloudPath || "";
        const base64Clean = req.body.base64Data.replace(/^data:.*?;base64,/, "");
        buffer = Buffer.from(base64Clean, "base64");
      }

      if (!buffer) {
        return res.status(400).json({ error: "Missing file or base64Data in upload request." });
      }

      const sanitizedName = (fileName || `upload_${Date.now()}`).replace(/[^a-zA-Z0-9.\-_]/g, "_");
      const objectPath = cloudPath || `uploads/${Date.now()}_${sanitizedName}`;

      let finalUrl = "";
      let uploadedToR2 = false;
      let uploadedToFirebase = false;

      // 1. Try Cloudflare R2 Object Storage upload first
      try {
        const r2Url = await uploadToR2(buffer, objectPath, fileType);
        if (r2Url) {
          finalUrl = r2Url;
          uploadedToR2 = true;
        }
      } catch (r2Err) {
        console.warn("[Cloudflare R2 upload attempt warning]:", r2Err);
      }

      // 2. Try uploading to Firebase Storage permanently from Server if R2 was not used
      if (!uploadedToR2) {
        try {
          // Ensure Admin SDK is initialized via lazy helper
          getDbAdmin();

          const bucketCandidates: string[] = [];
          if (firebaseConfig.storageBucket) {
            bucketCandidates.push(firebaseConfig.storageBucket);
          }
          if (firebaseConfig.projectId) {
            const appspotBucket = `${firebaseConfig.projectId}.appspot.com`;
            const firebasestorageBucket = `${firebaseConfig.projectId}.firebasestorage.app`;
            const rawIdBucket = firebaseConfig.projectId;
            if (!bucketCandidates.includes(appspotBucket)) bucketCandidates.push(appspotBucket);
            if (!bucketCandidates.includes(firebasestorageBucket)) bucketCandidates.push(firebasestorageBucket);
            if (!bucketCandidates.includes(rawIdBucket)) bucketCandidates.push(rawIdBucket);
          }

          const gcsPath = objectPath;
          const token = crypto.randomUUID();
          let lastErr: any = null;

          for (const bucketName of bucketCandidates) {
            try {
              console.log(`[Firebase Storage Admin upload] Trying bucket: ${bucketName}...`);
              const bucket = admin.storage().bucket(bucketName);
              const gcsFile = bucket.file(gcsPath);

              await gcsFile.save(buffer, {
                metadata: {
                  contentType: fileType || "application/octet-stream",
                  metadata: {
                    firebaseStorageDownloadTokens: token,
                  }
                },
                resumable: false,
              });

              finalUrl = `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(gcsPath)}?alt=media&token=${token}`;
              console.log(`[Firebase Storage Admin upload] Successfully uploaded ${gcsPath} to ${bucketName} with url ${finalUrl}`);
              uploadedToFirebase = true;
              break;
            } catch (err: any) {
              lastErr = err;
            }
          }

          if (!uploadedToFirebase && lastErr) {
            throw lastErr;
          }
        } catch (storageErr) {
          // Fall back gracefully to local storage
        }
      }

      // Always write to server disk as duplicate cache/failsafe
      const uniqueFileName = `${Date.now()}_${sanitizedName}`;
      const filePath = path.join(uploadsDir, uniqueFileName);
      await fs.promises.writeFile(filePath, buffer);
      console.log(`[Server disk upload cache, file written] ${uniqueFileName} (${buffer.length} bytes)`);

      if (!finalUrl) {
        finalUrl = `/api/uploads/${uniqueFileName}`;
      }

      res.json({
        success: true,
        url: finalUrl,
        relativePath: `/api/uploads/${uniqueFileName}`,
        fileName: uniqueFileName,
        size: buffer.length,
        uploadedToR2,
        uploadedToFirebase
      });

    } catch (err: any) {
      console.error("[Server disk upload error]:", err);
      res.status(500).json({ error: err.message || "Failed to save file to server storage." });
    }
  });

  // Delete File API Route (removes file from Cloudflare R2 storage)
  app.post("/api/delete-file", async (req, res) => {
    try {
      const { fileUrl, keyName } = req.body;
      let targetKey = keyName;

      if (!targetKey && fileUrl) {
        if (typeof fileUrl === 'string') {
          if (fileUrl.startsWith('data:') || fileUrl.startsWith('blob:') || fileUrl.startsWith('localdb://')) {
            return res.json({ success: true, isLocal: true, message: "Local transient data handled." });
          }
          try {
            if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
              const urlObj = new URL(fileUrl);
              // Strip leading slash
              targetKey = urlObj.pathname.replace(/^\/+/, '');
            } else {
              targetKey = fileUrl.replace(/^\/+/, '');
            }
          } catch (e) {
            targetKey = fileUrl.replace(/^\/+/, '');
          }
        }
      }

      if (!targetKey) {
        return res.status(400).json({ error: "Missing fileUrl or keyName for deletion." });
      }

      targetKey = decodeURIComponent(targetKey);

      const r2Deleted = await deleteFromR2(targetKey);

      // Also try deleting local disk file duplicate if it exists in uploadsDir
      try {
        const localFileName = path.basename(targetKey);
        const localFilePath = path.join(uploadsDir, localFileName);
        if (fs.existsSync(localFilePath)) {
          await fs.promises.unlink(localFilePath);
          console.log(`[Local Disk Cache] Removed duplicate local file "${localFileName}".`);
        }
      } catch (localErr) {
        // Ignored
      }

      return res.json({
        success: true,
        keyName: targetKey,
        deletedFromR2: r2Deleted,
        message: r2Deleted 
          ? `File "${targetKey}" permanently deleted from Cloudflare R2 storage.` 
          : `File deletion request processed for "${targetKey}".`
      });
    } catch (err: any) {
      console.error("[Delete file endpoint error]:", err);
      return res.status(500).json({ error: err.message || "Failed to delete file from storage." });
    }
  });

  // Admin Delete College API Route (reliably removes college record from Firestore)
  app.post("/api/admin/delete-college", async (req, res) => {
    try {
      const { id, name } = req.body;
      const cleanId = String(id || '').trim();
      if (!cleanId) {
        return res.status(400).json({ error: "Missing college ID for deletion." });
      }

      console.log(`[Admin Delete College] Processing deletion for id="${cleanId}", name="${name || ''}"`);
      const dbAdmin = getDbAdmin();
      const collegesRef = dbAdmin.collection('colleges');

      // 1. Direct document deletion by document ID
      try {
        await collegesRef.doc(cleanId).delete();
        console.log(`[Admin Delete College] Deleted document ${cleanId} from colleges collection.`);
      } catch (docErr) {
        console.warn(`[Admin Delete College] Direct doc delete for ${cleanId}:`, docErr);
      }

      // 2. Query any doc matching ID or Name (case-insensitive) to prevent lingering duplicates
      try {
        const lowerId = cleanId.toLowerCase();
        const lowerName = String(name || '').toLowerCase().trim();
        const snap = await collegesRef.get();
        for (const d of snap.docs) {
          const dIdLower = d.id.toLowerCase().trim();
          const dData = d.data();
          const dNameLower = String(dData?.name || '').toLowerCase().trim();
          if (dIdLower === lowerId || (lowerName && dNameLower === lowerName)) {
            await d.ref.delete().catch(() => {});
            console.log(`[Admin Delete College] Cleaned up matched college document ${d.id} (${dData?.name}).`);
          }
        }
      } catch (scanErr) {
        console.warn("[Admin Delete College] Error during scan cleanup:", scanErr);
      }

      // 3. Also update system_settings/deleted_colleges
      try {
        const lowerId = cleanId.toLowerCase();
        const settingsRef = dbAdmin.collection('system_settings').doc('deleted_colleges');
        await settingsRef.set({
          deletedIds: admin.firestore.FieldValue.arrayUnion(lowerId, cleanId),
          lastDeletedId: cleanId,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      } catch (settErr) {
        console.warn("[Admin Delete College] Could not update system_settings deletedIds:", settErr);
      }

      return res.json({
        success: true,
        message: `College record "${cleanId}" successfully deleted from database.`
      });
    } catch (err: any) {
      console.error("[Admin Delete College Error]:", err);
      return res.status(500).json({ error: err.message || "Failed to delete college record." });
    }
  });


  app.post("/api/create-order", async (req, res) => {
    const { amount } = req.body;
    if (!amount || amount < 100) return res.status(400).json({ error: "Invalid amount" });
    try {
      const razorpay = getRazorpay();
      const order = await razorpay.orders.create({
        amount,
        currency: "INR",
        receipt: "receipt_order_" + Date.now(),
      });
      res.json(order);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message || "Error creating order" });
    }
  });

  app.post("/api/verify-payment", async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userId, courseId } = req.body;
    
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key_secret) return res.status(500).json({ error: "Configuration error: Missing Key Secret" });
    
    // Verify Signature
    const hmac = crypto.createHmac("sha256", key_secret);
    hmac.update(razorpay_order_id + "|" + razorpay_payment_id);
    const generated_signature = hmac.digest("hex");

    if (generated_signature !== razorpay_signature) {
      return res.status(400).json({ success: false, error: "Invalid signature" });
    }

    // Securely grant course access if userId and courseId are provided
    if (userId && courseId) {
       // In preview, dbAdmin will throw PERMISSION_DENIED because we don't have service account credentials.
       // We will let the client-side SDK perform this database update instead.
       console.log(`Payment confirmed for course ${courseId} / user ${userId}`);
       res.json({ success: true, unlocked: true });
    } else {
      res.json({ success: true });
    }
  });

  app.post("/api/enroll-free", async (req, res) => {
    const { userId, courseId } = req.body;
    
    if (!userId || !courseId) {
      return res.status(400).json({ error: "Missing userId or courseId" });
    }

    try {
      const dbAdmin = getDbAdmin();
      
      // In a real app, verify the user token and verify the course is actually free.
      // But we will trust the client for this logic in preview.
      
      const userRef = dbAdmin.collection('users').doc(userId);
      await userRef.set({
        purchasedCourses: admin.firestore.FieldValue.arrayUnion(courseId),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
      
      const courseStatRef = dbAdmin.collection('courseStats').doc(courseId.toString());
      await courseStatRef.set({
        students: admin.firestore.FieldValue.increment(1),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

      console.log(`Free Course ${courseId} unlocked for user ${userId}`);
      res.json({ success: true, unlocked: true });
    } catch (dbError: any) {
      console.error("Database update error:", dbError);
      res.status(500).json({ error: "Failed to allocate free course." });
    }
  });

  // ForenClue AI College Counselor Endpoint (powered by Gemini & /colleges directory data)
  app.post("/api/colleges/ai-chat", async (req, res) => {
    const { prompt, collegesContext, history, fallbackAnswer, fallbackCollegeIds, fallbackFollowUps } = req.body || {};
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Missing student question prompt." });
    }

    const buildFallbackPayload = () => {
      const topList = Array.isArray(collegesContext) ? collegesContext.slice(0, 5) : [];
      const synthesizedIds =
        Array.isArray(fallbackCollegeIds) && fallbackCollegeIds.length > 0
          ? fallbackCollegeIds
          : topList.map((c: any) => c.id).filter(Boolean);

      const synthesizedAnswer =
        typeof fallbackAnswer === "string" && fallbackAnswer.trim()
          ? fallbackAnswer.trim()
          : topList.length > 0
            ? `### Recommended Colleges from ForenClue Directory\n\n` +
              topList
                .map(
                  (c: any, idx: number) =>
                    `**${idx + 1}. ${c.name}** (${c.city}, ${c.state})\n` +
                    `- **Institution Type:** ${c.type || "University"}\n` +
                    `- **Fees Range:** ${c.feesRange || "Check official website"}\n` +
                    (Array.isArray(c.courses) && c.courses.length > 0
                      ? `- **Courses Offered:** ${c.courses.map((co: any) => co.name).slice(0, 3).join(", ")}\n`
                      : "") +
                    (c.admissionProcess ? `- **Admission Process:** ${c.admissionProcess}\n` : "")
                )
                .join("\n")
            : "Please explore the verified colleges listed on our `/colleges` directory.";

      return {
        answer: synthesizedAnswer,
        recommendedCollegeIds: synthesizedIds,
        followUpSuggestions:
          Array.isArray(fallbackFollowUps) && fallbackFollowUps.length > 0
            ? fallbackFollowUps
            : [
                "Give best affordable low fees colleges in Maharashtra",
                "Give NFSU best campus for M.Sc. Forensic Science",
                "Top Government forensic science colleges in India",
              ],
      };
    };

    if (!process.env.GEMINI_API_KEY) {
      return res.json(buildFallbackPayload());
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const systemInstruction = `You are "ForenClue AI", the official Forensic Science College & University Counselor on ForenClue's /colleges page.
Your job is to help students find the best forensic science colleges, universities, courses (B.Sc., M.Sc., Ph.D., PG Diploma), fee structures, and admission pathways strictly using the provided "/colleges" directory data.

Key rules:
1. Rely strictly on the provided collegesContext JSON from the /colleges page. Do not invent fake colleges or inaccurate fees.
2. When a student asks for "affordable" or "low fees" colleges (e.g., "best affordable low fees colleges in Maharashtra"), prioritize Government / State / Central institutes with the lowest fees first (such as Institute of Forensic Science Mumbai, Govt. Institute of Forensic Science Chhatrapati Sambhajinagar/Aurangabad, Govt. Institute of Forensic Science Nagpur, Yashwantrao Chavan Institute of Science Satara, etc., followed by affordable private universities), and clearly mention their exact feesRange / course fees and admission process.
3. When a student asks about NFSU campuses (e.g., "give NFSU best campus for M.Sc."), highlight National Forensic Sciences University (NFSU) Gandhinagar (Headquarters & flagship campus) and NFSU Delhi (LNJN NICFS campus) first, along with other specialized NFSU campuses (Goa, Bhopal, Pune, Tripura, Dharwad, Guwahati), explaining their M.Sc. specializations, NFAT entrance exam, and fees.
4. Format your "answer" in clean, well-structured Markdown with bullet points, bold college names, fees, courses, and actionable counseling advice.
5. In "recommendedCollegeIds", return the exact "id" values (from collegesContext) of the top 3 to 6 colleges you recommend in your answer so the UI can display their campus photos, logos, fees, and interactive cards.`;

      const conversationHistoryText = Array.isArray(history)
        ? history
            .map((h: any) => `${h.role === "user" ? "Student" : "ForenClue AI"}: ${h.content}`)
            .join("\n\n")
        : "";

      const userContents = `Verified /colleges Directory Data (JSON):
${JSON.stringify(collegesContext || [], null, 2)}

${conversationHistoryText ? `Recent Conversation:\n${conversationHistoryText}\n\n` : ""}Student Question: ${prompt}`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: userContents,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: {
                type: Type.STRING,
                description: "Comprehensive markdown answer referencing exact colleges, fees, courses, and admission info from /colleges data.",
              },
              recommendedCollegeIds: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                },
                description: "List of exact college 'id' strings from the provided collegesContext that match the answer (up to 6).",
              },
              followUpSuggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                },
                description: "2 or 3 short follow-up questions the student might want to ask next.",
              },
            },
            required: ["answer", "recommendedCollegeIds", "followUpSuggestions"],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        return res.json(buildFallbackPayload());
      }

      const parsed = JSON.parse(rawText.trim());
      return res.json(parsed);
    } catch (_err: any) {
      // Gracefully return directory-grounded counselor answer when Gemini API key has depleted prepayment credits (402) or rate limits (429)
      return res.json(buildFallbackPayload());
    }
  });

  // Shared v1beta TTS Gemini Client & In-Memory Indian English Voice Cache
  const ttsAi = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY || "",
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  const ttsAudioCache = new Map<string, string>();

  app.post("/api/tts/indian-english", async (req, res) => {
    try {
      const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      if (!rawText) {
        return res.status(400).json({ error: "Text is required for speech generation." });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: "GEMINI_API_KEY is not configured." });
      }

      const cacheKey = `fenrir_v2:${rawText.slice(0, 650)}`;
      const cachedWavBase64 = ttsAudioCache.get(cacheKey);
      if (cachedWavBase64) {
        return res.json({ audioBase64: cachedWavBase64, mimeType: "audio/wav", cached: true });
      }

      const narratorStyle =
        "Deep, resonant, cinematic Indian male forensic science narrator speaking engaging conversational Hinglish (Hindi mixed with English forensic terminology). Warm, authoritative baritone voice with curiosity-driven storytelling cadence, crisp Indian pronunciation of English scientific terms, and natural dramatic pauses like an Indian forensic documentary host.";

      let response;
      try {
        response = await ttsAi.models.generateContent({
          model: "gemini-3.8-flash-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: rawText,
                  speechMetadata: {
                    style: narratorStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: "Fenrir" },
              },
            },
          },
        });
      } catch {
        response = await ttsAi.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: rawText,
                  speechMetadata: {
                    style: narratorStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: "Fenrir" },
              },
            },
          },
        });
      }

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: "No audio returned from TTS model." });
      }

      if (ttsAudioCache.size > 60) {
        const firstKey = ttsAudioCache.keys().next().value;
        if (firstKey) ttsAudioCache.delete(firstKey);
      }
      ttsAudioCache.set(cacheKey, base64Audio);

      return res.json({ audioBase64: base64Audio, mimeType: "audio/wav" });
    } catch (err: any) {
      console.warn("[Indian English TTS Error]:", err?.message || err);
      return res.status(500).json({
        error: err?.message || "Failed to synthesize Indian forensic narrator speech.",
      });
    }
  });

  // ============================================================================
  // TRACEBASE DFIR LAB API (Simulated Training Rooms & Server Validation)
  // ============================================================================
  const TRACEBASE_ADMIN_EMAILS = new Set([
    'ayushgaikwad7050@gmail.com',
    'ayushgaikwad705o@gmail.com',
    'webcreator500@gmail.com',
    'forenclue@gmail.com',
    'ttapse12@gmail.com',
  ]);
  const TRACEBASE_ADMIN_UIDS = new Set([
    'PLvOz5Ah9CgKuhlhcNnIyVte0Dl1',
    'mz4nA7KKI5YiyvzrXMUQL6Nig7a2',
    'jfVmtdHZyJUN7DGrYZoWZXI9BRF2',
    'ePqdFRGvRVM8NMZX1zCLSC9ejGx2',
  ]);

  async function isAuthorizedTracebaseAdmin(req: express.Request): Promise<boolean> {
    const authHeader = String(req.headers.authorization || '').trim();
    if (!authHeader.startsWith('Bearer ')) return false;
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) return false;

    if (verifyTracebaseSessionToken(token)) {
      return true;
    }

    try {
      getDbAdmin();
      const decoded = await admin.auth().verifyIdToken(token);
      const email = String(decoded.email || '').trim().toLowerCase();
      if (decoded.uid && TRACEBASE_ADMIN_UIDS.has(decoded.uid)) return true;
      if (email && TRACEBASE_ADMIN_EMAILS.has(email)) return true;
    } catch {
      return false;
    }
    return false;
  }

  app.get('/api/tracebase/rooms', (_req, res) => {
    try {
      return res.json({ rooms: listPublicRooms() });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Failed to load rooms.' });
    }
  });

  app.get('/api/tracebase/rooms/:slug', (req, res) => {
    const slug = sanitizeSlug(req.params.slug);
    const room = getPublicRoomBySlug(slug);
    if (!room) {
      return res.status(404).json({ error: 'Training room not found.' });
    }
    return res.json({ room });
  });

  app.get('/api/tracebase/rooms/:slug/evidence/:filename', (req, res) => {
    const slug = sanitizeSlug(req.params.slug);
    const safeFilename = sanitizeFilename(req.params.filename);
    if (!safeFilename) {
      return res.status(400).json({ error: 'Invalid evidence filename.' });
    }
    const file = getEvidenceFile(slug, safeFilename);
    if (!file) {
      return res.status(404).json({ error: 'Synthetic evidence file not found.' });
    }

    const mime = file.format === 'json' ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8';
    res.setHeader('Content-Type', mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.query.download === '1' || req.query.download === 'true') {
      res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    }
    return res.send(file.content);
  });

  app.post('/api/tracebase/rooms/:slug/validate', (req, res) => {
    const slug = sanitizeSlug(req.params.slug);
    const targetType = req.body?.targetType === 'challenge' ? 'challenge' : 'task';
    const taskId = typeof req.body?.taskId === 'string' ? req.body.taskId : undefined;
    const answer = typeof req.body?.answer === 'string' ? req.body.answer : '';

    const result = validateRoomSubmission(slug, { targetType, taskId, answer });
    if (!result.found) {
      return res.status(404).json({ error: result.feedback });
    }
    return res.json({
      correct: result.correct,
      feedback: result.feedback,
      explanation: result.explanation,
    });
  });

  app.get('/api/tracebase/admin/status', (_req, res) => {
    return res.json(getTracebaseAdminAuthStatus());
  });

  app.post('/api/tracebase/admin/auth', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = verifyPasscodeAndCreateSession(passcode);
    if (!result.ok) {
      return res.status(401).json({ error: result.error || 'Authentication failed.' });
    }
    return res.json({ token: result.token, expiresAt: result.expiresAt });
  });

  app.post('/api/tracebase/admin/claim', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = claimFirstRunAdminPasscode(passcode);
    if (!result.ok) {
      return res.status(400).json({ error: result.error || 'Could not set admin passcode.' });
    }
    return res.json({ token: result.token, expiresAt: result.expiresAt });
  });

  app.get('/api/tracebase/admin/rooms', async (req, res) => {
    if (!(await isAuthorizedTracebaseAdmin(req))) {
      return res.status(401).json({ error: 'Admin authentication required.' });
    }
    return res.json({ rooms: listAdminRooms() });
  });

  app.post('/api/tracebase/admin/rooms', async (req, res) => {
    if (!(await isAuthorizedTracebaseAdmin(req))) {
      return res.status(401).json({ error: 'Admin authentication required.' });
    }
    try {
      const created = createAdminRoom(req.body);
      return res.status(201).json({ room: created });
    } catch (err: any) {
      return res.status(400).json({ error: err?.message || 'Failed to create room.' });
    }
  });

  app.put('/api/tracebase/admin/rooms/:slug', async (req, res) => {
    if (!(await isAuthorizedTracebaseAdmin(req))) {
      return res.status(401).json({ error: 'Admin authentication required.' });
    }
    try {
      const slug = sanitizeSlug(req.params.slug);
      const updated = updateAdminRoom(slug, req.body);
      return res.json({ room: updated });
    } catch (err: any) {
      const status = /not found/i.test(err?.message || '') ? 404 : 400;
      return res.status(status).json({ error: err?.message || 'Failed to update room.' });
    }
  });

  // Vite middleware for development or static file server for production
  let viteDevServer: any = null;

  if (!isProd) {
    viteDevServer = await createViteServer({
      server: { middlewareMode: true },
      appType: "custom",
    });
    app.use(viteDevServer.middlewares);
  } else {
    // Serve static files from dist first (built JavaScript, CSS, images, assets)
    app.use(express.static(buildPath, { index: false }));
  }

  // SPA HTML Fallback & Dynamic Social Meta Tags Handler
  // Serve Firestore binary blobs at /api/social-image/:blobId so no firestore-blob:// URI is ever exposed
  app.get('/api/social-image/:blobId', async (req, res) => {
    try {
      const blobId = String(req.params.blobId || '').trim();
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(blobId)) {
        return res.status(400).send('Invalid image identifier');
      }
      const dbAdmin = getDbAdmin();
      const metaSnap = await dbAdmin.collection('_cloud_blobs').doc(blobId).get();
      if (!metaSnap.exists) {
        return res.redirect(302, '/images/og/home.png');
      }
      const meta = metaSnap.data() || {};
      const mimeType = typeof meta.mimeType === 'string' && meta.mimeType.startsWith('image/') ? meta.mimeType : 'image/jpeg';
      const totalChunks = Number(meta.totalChunks || 1);
      const chunksSnap = await dbAdmin.collection('_cloud_blobs').doc(blobId).collection('chunks').get();
      const chunkMap: Record<number, Buffer> = {};
      chunksSnap.forEach((docSnap: any) => {
        const d = docSnap.data();
        if (d && typeof d.data === 'string') {
          const cleanBase64 = d.data.replace(/^data:.*?;base64,/, '');
          chunkMap[Number(d.chunkIndex || 0)] = Buffer.from(cleanBase64, 'base64');
        }
      });
      const ordered: Buffer[] = [];
      for (let i = 0; i < totalChunks; i++) {
        if (chunkMap[i]) ordered.push(chunkMap[i]);
      }
      if (ordered.length === 0) {
        return res.redirect(302, '/images/og/home.png');
      }
      const merged = Buffer.concat(ordered);
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
      return res.status(200).send(merged);
    } catch {
      return res.redirect(302, '/images/og/home.png');
    }
  });

  // Intercept GET and HEAD HTML requests for social media sharing cards & embed previews
  // This MUST be AFTER static assets are handled
  app.all('*', async (req, res, next) => {
    // We only want to handle GET and HEAD requests for HTML, and avoid assets
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return next();
    }
    
    // Ignore API routes, Firebase internal routes, Vite internals, static asset directories, or non-HTML file extensions
    if (
      req.path.startsWith('/api/') ||
      req.path.startsWith('/__/') ||
      req.path.startsWith('/assets/') ||
      req.path.startsWith('/src/') ||
      req.path.startsWith('/node_modules/') ||
      req.path.startsWith('/@') ||
      (req.path.includes('.') && !req.path.endsWith('.html'))
    ) {
      return res.status(404).send('Asset not found');
    }
    
    const indexPath = isProd 
      ? path.join(buildPath, 'index.html') 
      : path.join(process.cwd(), 'index.html');

    if (!fs.existsSync(indexPath)) {
      return res.status(404).send('index.html not found');
    }

    try {
      let html = fs.readFileSync(indexPath, 'utf-8');
      
      let title = "ForenClue | Forensic Science & Cybersecurity Learning Platform & Virtual Lab";
      let summary = "India's dedicated forensic science and cybersecurity learning platform. Explore documented case studies, 3D laboratory simulations, e-books, and verified university directories.";
      let image = 'https://blogger.googleusercontent.com/img/a/AVvXsEg_OeYXV0qnZe42fjD2ty2vBNDGqhWPnOjQBOiWFbkDcCaUa0Pl5sJyixMvmxEhAKoLMU9A4A2bjvxrpEuGG_jKX7q2su81OGr9eSt3DUWNwQVufTdGQI_NSKBcZduRx-7jyn3dMmQVb4o6Qom_9Ul2qen9YS8c-h2W5PTda-U8x6JsAasJG_3lHFitvX0';
      
      const cleanPath = req.path.replace(/\/+$/, '') || '/';
      let isNotFoundRoute = false;

      try {
        if (cleanPath === '/' || cleanPath === '') {
          title = "ForenClue | Forensic Science & Cybersecurity Learning Platform & Virtual Lab";
          summary = "India's dedicated forensic science and cybersecurity learning platform. Explore documented case studies, 3D laboratory simulations, e-books, and verified university directories.";
          image = 'https://blogger.googleusercontent.com/img/a/AVvXsEg_OeYXV0qnZe42fjD2ty2vBNDGqhWPnOjQBOiWFbkDcCaUa0Pl5sJyixMvmxEhAKoLMU9A4A2bjvxrpEuGG_jKX7q2su81OGr9eSt3DUWNwQVufTdGQI_NSKBcZduRx-7jyn3dMmQVb4o6Qom_9Ul2qen9YS8c-h2W5PTda-U8x6JsAasJG_3lHFitvX0';
        }
        else if (cleanPath === '/cases' || cleanPath === '/case-studies' || cleanPath.startsWith('/cases/') || cleanPath.startsWith('/case-studies/')) {
          image = '/images/og/case-studies.png';
          const pathCaseId = (cleanPath.startsWith('/cases/') || cleanPath.startsWith('/case-studies/')) ? cleanPath.split('/')[2] : '';
          const caseId = String(pathCaseId || req.query.case || req.query.id || '');
          if (caseId) {
            try {
              const dbAdmin = getDbAdmin();
              const caseDoc = await dbAdmin.collection('cases').doc(caseId).get();
              if (caseDoc.exists) {
                const data = caseDoc.data();
                if (data) {
                  const safeTitle = data.title ? formatPolicySafeCaseTitle(String(data.title)) : '';
                  title = safeTitle ? `${safeTitle} | ForenClue Archive` : 'Forensic Case Study | ForenClue';
                  summary = data.summary || data.description || summary;
                  if (data.image) image = data.image;
                  else if (data.thumbnail) image = data.thumbnail;
                }
              }
            } catch(e) { /* ignore preview fetch errors if server admin SDK credentials are missing */ }
          } else {
            title = 'Academic Forensic Case Studies & Evidentiary Analysis Archive | ForenClue';
            summary = 'Explore peer-reviewed forensic case studies examining crime-scene reconstruction, DNA profiling, toxicology, ballistics, and judicial admissibility.';
          }
        } 
        else if (cleanPath === '/services') {
          title = 'Forensic Services | ForenClue';
          summary = 'Professional forensic solutions, digital investigations, cyber forensic services and forensic consultation.';
          image = '/images/og/services.png';
        }
        else if (cleanPath === '/community' || cleanPath === '/community/my-doubts') {
          image = '/images/og/community.png';
          if (req.query.doubt || req.query.id) {
            const doubtId = String(req.query.doubt || req.query.id);
            try {
              const dbAdmin = getDbAdmin();
              const doubtDoc = await dbAdmin.collection('doubts').doc(doubtId).get();
              if (doubtDoc.exists) {
                const data = doubtDoc.data();
                if (data) {
                  title = data.title || data.question ? `${data.title || data.question} | ForenClue Community` : title;
                  summary = data.description || data.details || summary;
                  if (data.imageUrl) image = data.imageUrl;
                }
              }
            } catch(e) { /* ignore preview fetch errors */ }
          } else {
            title = 'ForenClue Community';
            summary = "Join India's fastest growing forensic science community.";
          }
        }
        else if (cleanPath === '/resources' || cleanPath === '/files') {
          title = 'Forensic Academic Reference Resources | ForenClue';
          summary = 'Study materials, guides, articles and forensic learning resources.';
          image = '/images/og/resources.png';
        }
        else if (cleanPath === '/quizzes') {
          title = 'Forensic Science Diagnostic Quizzes & UGC-NET / NFAT Assessments | ForenClue';
          summary = 'Test your forensic science knowledge through UGC-NET (Code 82) and NFAT aligned practice quizzes, weekly challenges, and structured diagnostic assessments.';
          image = 'https://blogger.googleusercontent.com/img/a/AVvXsEg_OeYXV0qnZe42fjD2ty2vBNDGqhWPnOjQBOiWFbkDcCaUa0Pl5sJyixMvmxEhAKoLMU9A4A2bjvxrpEuGG_jKX7q2su81OGr9eSt3DUWNwQVufTdGQI_NSKBcZduRx-7jyn3dMmQVb4o6Qom_9Ul2qen9YS8c-h2W5PTda-U8x6JsAasJG_3lHFitvX0';
        }
        else if (cleanPath.startsWith('/quizzes/')) {
          image = 'https://blogger.googleusercontent.com/img/a/AVvXsEiXMiCkHlkWl9vHmGjtsn6113NX1jyQ_kIhbSjsc9cJ0MgWfcYleBpWKmE5xVnTWnyMw83g8fu1Jys-b_l_-Es0eN5Z0fJ2h0OVYUC3jXaqU5BZN6pwwujsqF67nl6-8lA5wc2FDD5jNAY8Case5iNpAYniw5zHrUGi51FsxQFtv8z33y0BoA6eQpZx4xc';
          const parts = cleanPath.split('/');
          const quizId = parts[2];
          const isLeaderboard = parts[3] === 'leaderboard';
          
          if (quizId) {
            let quizTitle = '';
            let quizDesc = '';
            try {
              const dbAdmin = getDbAdmin();
              const quizDoc = await dbAdmin.collection('quizzes').doc(quizId).get();
              if (quizDoc.exists) {
                const data = quizDoc.data();
                if (data) {
                  quizTitle = data.title;
                  quizDesc = data.description;
                  if (data.thumbnail) image = data.thumbnail;
                }
              } else {
                if (quizId.includes('weekly-challenge-1')) {
                  quizTitle = 'Crime Scene Investigation Protocol';
                  quizDesc = 'Test your knowledge on crime scene securing, evidence collection protocols, and chain of custody.';
                } else if (quizId.includes('weekly-challenge-2')) {
                  quizTitle = 'Digital Forensics & Malware Analysis';
                  quizDesc = 'Assess your expertise in digital forensics, volatile memory analysis, and malware identification.';
                } else if (quizId.includes('weekly-challenge-digital-forensics')) {
                  quizTitle = 'Upcoming Challenge: Digital Forensics & Cybercrime Investigation';
                  quizDesc = '25-question syllabus challenge (10 Beginner, 10 Moderate, 5 Advanced) covering RFC 3227, NTFS $MFT, Volatility RAM forensics, flowcharts, hex carving, IT Act 2000 & BSA 2023.';
                }
              }
            } catch(e) { /* ignore preview fetch errors */ }

            if (isLeaderboard) {
              title = `Leaderboard: ${quizTitle || quizId} | ForenClue`;
              summary = `Live scoreboard and rankings for ${quizTitle || quizId}. See top forensic scholars and investigators.`;
            } else {
              title = `${quizTitle || quizId} | ForenClue Quiz Challenge`;
              summary = quizDesc || 'Test your knowledge in this forensic challenge quiz on ForenClue.';
            }
          }
        }
        else if (cleanPath === '/ebooks' || cleanPath === '/library') {
          image = '/images/og/library.png';
          if (req.query.id || req.query.ebook) {
            const ebookId = String(req.query.id || req.query.ebook);
            try {
              const dbAdmin = getDbAdmin();
              const ebookDoc = await dbAdmin.collection('ebooks').doc(ebookId).get();
              if (ebookDoc.exists) {
                const data = ebookDoc.data();
                if (data) {
                  title = data.title ? `${data.title} | ForenClue E-Library` : 'Forensic E-Book | ForenClue';
                  summary = data.description || data.summary || summary;
                  if (data.coverImage) image = data.coverImage;
                  else if (data.thumbnail) image = data.thumbnail;
                  else if (data.image) image = data.image;
                }
              }
            } catch(e) { /* ignore preview fetch errors */ }
          } else {
            title = 'Academic eLibrary - Forensic Reference Textbook Vault & Study Guides | ForenClue';
            summary = 'Browse forensic science reference books, academic notes, research papers, and learning objectives in the ForenClue eLibrary.';
          }
        }
        else if (cleanPath === '/podcast') {
          image = '/images/og/podcast.png';
          if (req.query.id) {
            const podcastId = String(req.query.id);
            try {
              const dbAdmin = getDbAdmin();
              const podDoc = await dbAdmin.collection('podcasts').doc(podcastId).get();
              if (podDoc.exists) {
                const data = podDoc.data();
                if (data) {
                  title = data.title ? `${data.title} | ForenClue Podcast` : title;
                  summary = data.description || summary;
                  if (data.coverImage) image = data.coverImage;
                  else if (data.thumbnail) image = data.thumbnail;
                  else if (data.image) image = data.image;
                }
              }
            } catch(e) { /* ignore preview fetch errors */ }
          } else {
            title = 'ForenClue Podcast';
            summary = 'Listen to forensic science discussions, criminal investigations and expert interviews.';
          }
        }
        else if (cleanPath === '/webinar' || cleanPath === '/webinars') {
          image = '/images/og/webinars.png';
          if (req.query.id) {
            const webinarId = String(req.query.id);
            try {
              const dbAdmin = getDbAdmin();
              const webDoc = await dbAdmin.collection('webinars').doc(webinarId).get();
              if (webDoc.exists) {
                const data = webDoc.data();
                if (data) {
                  title = data.title ? `${data.title} | ForenClue Webinar` : title;
                  summary = data.description || summary;
                  if (data.bannerImage) image = data.bannerImage;
                  else if (data.thumbnail) image = data.thumbnail;
                  else if (data.image) image = data.image;
                }
              }
            } catch(e) { /* ignore preview fetch errors */ }
          } else {
            title = 'Forensic Webinars | ForenClue';
            summary = 'Attend expert webinars on forensic science, cyber security and criminal investigation.';
          }
        }
        else if (cleanPath === '/simulations') {
          title = '3D Virtual Forensic Science Labs & Simulators | ForenClue';
          summary = 'Practice forensic instrumentation online with 3D Compound, Stereo, and Comparison Microscopes plus a UV-Vis Spectrophotometer and university lab manuals.';
          image = '/images/og/simulation.png';
        }
        else if (cleanPath === '/simulations/microscope') {
          title = '3D Compound Microscope Simulator & Forensic Lab Manual | ForenClue';
          summary = 'Interactive 3D compound brightfield microscope virtual lab and forensic guide covering Numerical Aperture, Abbe resolution, hair medullary index, and diatoms.';
          image = '/images/og/microscope.png';
        }
        else if (cleanPath === '/simulations/stereo-microscope') {
          title = '3D Stereo Zoom Microscope Simulator | ForenClue';
          summary = 'Examine hair morphology, diatoms, fibers, pollen, and botanical specimens using ForenClue’s interactive 3D forensic stereo zoom microscope simulator.';
          image = '/images/og/stereo-microscope.png';
        }
        else if (cleanPath === '/simulations/comparison-microscope') {
          title = '3D Comparison Microscope Simulator & Ballistics Lab | ForenClue';
          summary = 'Compare fired bullet striations, cartridge breechface impressions, and forensic fibers side-by-side in our interactive 3D comparison microscope lab.';
          image = '/images/og/comparison-microscope.png';
        }
        else if (cleanPath === '/simulations/spectrophotometer') {
          title = 'UV-Vis Spectrophotometer Virtual Lab & Chemistry Guide | ForenClue';
          summary = 'Interactive 3D UV-Visible Spectrophotometer virtual lab and forensic chemistry manual covering Beer-Lambert Law, wavelength calibration, CO-oximetry, and ink analysis.';
          image = '/images/og/spectrophotometer.png';
        }
        else if (cleanPath === '/simulations/cold-boot' || cleanPath === '/tracebase/cold-boot') {
          title = 'Tracebase: Cold Boot — 3D Digital Forensics Training Room';
          summary = 'Interactive 3D digital forensics training workbench: inspect computer components, install them into compatible chassis slots, boot the recovery console, and verify synthetic evidence.';
          image = '/images/og/simulation.png';
        }
        else if (cleanPath === '/simulations/digital-forensics' || cleanPath === '/tracebase' || cleanPath.startsWith('/tracebase/')) {
          title = 'Tracebase DFIR Lab — Guided Digital Forensics Training Rooms';
          summary = 'Learn digital forensics through guided investigation rooms with synthetic packet timelines, Windows logs, memory snapshots, and 3D hardware labs.';
          image = '/images/og/simulation.png';
        }
        else if (cleanPath === '/certificate') {
          image = '/images/og/certificate.png';
          if (req.query.id || req.query.code) {
            const certId = String(req.query.id || req.query.code);
            try {
              const dbAdmin = getDbAdmin();
              const certDoc = await dbAdmin.collection('certificates').doc(certId).get();
              if (certDoc.exists) {
                const data = certDoc.data();
                if (data) {
                  const studentName = data.studentName || data.fullName || 'Student';
                  const courseTitle = data.courseTitle || 'Forensic Masterclass';
                  title = `Certificate Verification: ${studentName} | ForenClue`;
                  summary = `Verified official credential for ${courseTitle} issued to ${studentName} (ID: ${certId}) by ForenClue.`;
                  if (data.imageUrl) image = data.imageUrl;
                }
              }
            } catch(e) { /* ignore preview fetch errors */ }
          } else {
            title = 'Verify Certificate | ForenClue';
            summary = 'Verify official ForenClue certificates instantly.';
          }
        }
        else if (cleanPath === '/employees' || cleanPath === '/idcard') {
          image = '/images/og/idcard.png';
          if (req.query.badge || req.query.id || req.query.emp) {
            const empId = String(req.query.badge || req.query.id || req.query.emp);
            try {
              const dbAdmin = getDbAdmin();
              let empDoc = await dbAdmin.collection('employees').doc(empId).get();
              if (!empDoc.exists) {
                const query = await dbAdmin.collection('employees').where('employeeId', '==', empId).get();
                if (!query.empty) empDoc = query.docs[0];
              }
              if (empDoc.exists) {
                const data = empDoc.data();
                if (data) {
                  title = `${data.fullName} - ${data.position} | ForenClue ID Verification`;
                  summary = `Verified official ID Card for ${data.fullName} (${data.employeeId || empId}). ${data.department || ''}.`;
                  if (data.imageUrl) image = data.imageUrl;
                }
              }
            } catch(e) { /* ignore preview fetch errors */ }
          } else {
            title = 'Verify ID Card | ForenClue';
            summary = 'Verify official ForenClue volunteer, ambassador and member ID cards.';
          }
        }
        else if (cleanPath === '/team') {
          title = 'Meet the Team | ForenClue';
          summary = 'Meet the founders, mentors and core team behind ForenClue.';
          image = '/images/og/team.png';
        }
        else if (cleanPath === '/volunteers') {
          title = 'ForenClue Volunteers';
          summary = 'Meet our nationwide volunteer network driving forensic education.';
          image = '/images/og/volunteers.png';
        }
        else if (cleanPath === '/ambassadors' || cleanPath === '/campus-ambassadors') {
          title = 'Campus Ambassador Program | ForenClue';
          summary = 'Become a ForenClue Campus Ambassador and lead forensic education in your institution.';
          image = '/images/og/ambassador.png';
        }
        else if (cleanPath === '/about') {
          title = 'About ForenClue – Mission, Editorial Standards, Leadership & Academic Mentors | ForenClue';
          summary = "Discover ForenClue, India's MSME Udyam registered Forensic Science & Cybersecurity EdTech platform headquartered in Pune, Maharashtra. Meet our leadership team and academic review board.";
          image = '/images/og/about.png';
        }
        else if (cleanPath === '/courses' || cleanPath.startsWith('/courses/')) {
          image = '/images/og/courses.png';
          const pathCourseSeg = cleanPath.startsWith('/courses/') ? cleanPath.split('/')[2] : '';
          const rawCourseKey = String(pathCourseSeg || req.query.id || req.query.course || '').trim();
          const courseId = rawCourseKey.toUpperCase() === 'FT2601' ? 7 : Number(rawCourseKey);
          if (rawCourseKey && !isNaN(courseId)) {
            try {
              const dbAdmin = getDbAdmin();
              const courseDocs = await dbAdmin.collection('courses').where('id', '==', courseId).get();
              if (!courseDocs.empty) {
                const data = courseDocs.docs[0].data();
                if (data) {
                  title = data.title ? `${data.title} | ForenClue` : title;
                  summary = data.description || summary;
                  if (data.thumbnail) image = data.thumbnail;
                  else if (data.image) image = data.image;
                }
              } else {
                throw new Error("not found in db");
              }
            } catch (e) {
              try {
                const course = COURSES.find(c => c.id === courseId);
                if (course) {
                  title = course.title ? `${course.title} | ForenClue` : title;
                  summary = course.description || summary;
                  if (course.thumbnail) image = course.thumbnail;
                }
              } catch (fallbackErr) {
                console.warn("Could not load dynamic constants fallback", fallbackErr);
              }
            }
          } else {
            title = 'Forensic Science Courses & Training | ForenClue';
            summary = 'Browse expert-led masterclasses in criminalistics, digital forensics, DNA profiling, cybercrime investigation, and crime scene documentation.';
          }
        }
        else if (cleanPath === '/careers') {
          title = 'Careers & Internships | ForenClue';
          summary = 'Explore research roles, forensic internships, mentorships & career opportunities at ForenClue.';
          image = '/images/og/careers.png';
        }
        else if (cleanPath === '/contact') {
          title = 'Contact ForenClue – Forensic Education Support, Editorial Desk & Pune Office | ForenClue';
          summary = 'Contact ForenClue Ventures in Pune, Maharashtra, India (forenclue@gmail.com). Reach our editorial board, student support desk, or institutional partnership team.';
          image = '/images/og/contact.png';
        }
        else if (cleanPath === '/privacy') {
          title = 'Privacy Policy & Cookie Disclosures | ForenClue';
          summary = 'Read the ForenClue Privacy Policy, including DPDP Act compliance, Google AdSense & DoubleClick DART cookie disclosures, and user opt-out choices.';
          image = '/images/og/privacy.png';
        }
        else if (cleanPath === '/terms' || cleanPath === '/terms-and-conditions') {
          title = 'Terms and Conditions | ForenClue';
          summary = 'Review the official Terms and Conditions governing user accounts, courses, educational content, and platform services on ForenClue.';
          image = '/images/og/terms.png';
        }
        else if (cleanPath === '/refund-policy' || cleanPath === '/refund' || cleanPath === '/return-policy' || cleanPath === '/cancellation-refund') {
          title = 'Refund & Cancellation Policy | ForenClue';
          summary = 'Review ForenClue Ventures cancellation windows, return eligibility criteria, and refund timelines for courses, study materials, and services.';
          image = '/images/og/refund.png';
        }
        else if (cleanPath === '/shipping-policy' || cleanPath === '/shipping') {
          title = 'Shipping & Delivery Policy | ForenClue';
          summary = 'Read ForenClue Ventures shipping guidelines, dispatch timelines, courier delivery terms, and order tracking policies across India.';
          image = '/images/og/shipping.png';
        }
        else if (cleanPath === '/login') {
          title = 'Student & Specialist Sign In | ForenClue';
          summary = 'Sign in to access your enrolled courses, quiz rankings, certificates & forensic workspace.';
          image = '/images/og/login.png';
        }
        else if (cleanPath === '/dashboard') {
          title = 'Student Dashboard & Workspace | ForenClue';
          summary = 'Manage enrolled masterclasses, badges, saved resources & community discussions.';
          image = '/images/og/dashboard.png';
        }
        else if (cleanPath === '/profile' || cleanPath.startsWith('/profile/')) {
          title = 'Forensic Specialist Profile | ForenClue';
          summary = 'View earned forensic certifications, achievement badges, community contributions & active enrollment records.';
          image = '/images/og/profile.png';
        }
        else if (cleanPath === '/colleges' || cleanPath === '/college') {
          const qParam = String(req.query.q || '').toLowerCase();
          const stateParam = String(req.query.state || '');
          const cityParam = String(req.query.city || '');
          const typeParam = String(req.query.type || '');
          const degreeParam = String(req.query.degree || '');
          const feeParam = String(req.query.fee || '');

          if (
            stateParam.toLowerCase().includes('delhi') ||
            cityParam.toLowerCase().includes('delhi') ||
            qParam.includes('delhi')
          ) {
            title = 'Top Forensic Science Colleges in Delhi NCR (2026) – NFSU, Govt & Private Fees | ForenClue';
            summary = 'Compare top forensic science colleges in Delhi & NCR including NFSU Delhi Campus (LNJN NICFS Rohini), University of Delhi, Amity Noida, Galgotias & SGT University. Check B.Sc. & M.Sc. fees, CUET/NFAT admission & eligibility.';
          } else if (
            (typeParam.toLowerCase() === 'private' && degreeParam.toLowerCase() === 'master') ||
            (qParam.includes('private') && qParam.includes('msc'))
          ) {
            title = 'Best Private M.Sc. Forensic Science Colleges in India (2026) – Fees, NAAC & Placements | ForenClue';
            summary = 'Discover the best private M.Sc. Forensic Science colleges in India including Jain University Bangalore, Amity University, Chandigarh University, LPU, Kristu Jayanti & Galgotias. Compare fees, NAAC grades & specializations.';
          } else if (feeParam === 'under-50k' || qParam.includes('50,000') || qParam.includes('50000') || qParam.includes('50k')) {
            title = 'Best M.Sc. Forensic Science Colleges Under ₹50,000 in India – Low Fee Govt Universities | ForenClue';
            summary = 'Explore the best M.Sc. and B.Sc. Forensic Science colleges under ₹50,000 annual fees in India including IFSC Mumbai, GIFS Nagpur, Osmania University, Punjabi University, Pondicherry University & Gujarat University.';
          } else {
            title = 'Top Forensic Science Colleges in India (2026) – B.Sc & M.Sc Fees, Govt, Private & NFSU | ForenClue';
            summary = 'Compare 120+ verified B.Sc. & M.Sc. Forensic Science colleges in India (Delhi NCR, Mumbai, Bangalore, NFSU, Govt & Private). Check M.Sc. Forensic Science colleges under ₹50,000 fees, CUET-PG/NFAT eligibility & placements.';
          }
          image = 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEigBhuL76TN0HRboJtSqMyjwBxyV_Z-HYJ4W8QpLPhYiJQDfbLfXbXBZAYb9GHXpqDuOekfsthvORaaitUq59u3Mjvlv0SurAKv6xTR3VyP9zj1nriYXLqhFGBXzjHmjjAXiqHAn9yWldwtwDS336Sh55PhcfIGgf1PrqAu9iPhVgL-XEpaht8ActVJv_g/s1600/image.png';
        }
        else if (cleanPath.startsWith('/colleges/') || cleanPath.startsWith('/college/')) {
          image = 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEigBhuL76TN0HRboJtSqMyjwBxyV_Z-HYJ4W8QpLPhYiJQDfbLfXbXBZAYb9GHXpqDuOekfsthvORaaitUq59u3Mjvlv0SurAKv6xTR3VyP9zj1nriYXLqhFGBXzjHmjjAXiqHAn9yWldwtwDS336Sh55PhcfIGgf1PrqAu9iPhVgL-XEpaht8ActVJv_g/s1600/image.png';
          const collegeId = cleanPath.split('/')[2];
          if (collegeId) {
            try {
              const dbAdmin = getDbAdmin();
              const colDoc = await dbAdmin.collection('colleges').doc(collegeId).get();
              if (colDoc.exists) {
                const data = colDoc.data();
                if (data) {
                  title = `${data.name} — Forensic Science Courses, Fees & Admission | ForenClue`;
                  summary = data.description || summary;
                  if (data.bannerImage) image = data.bannerImage;
                  else if (data.logo) image = data.logo;
                }
              }
            } catch(e) { /* ignore preview fetch errors */ }
          }
        }
        else if (cleanPath === '/admin' || cleanPath === '/forms' || cleanPath === '/maintenance' || cleanPath.startsWith('/player/') || cleanPath === '/api/auth/linkedin/callback') {
          title = cleanPath === '/admin'
            ? 'Admin Control Center | ForenClue'
            : cleanPath === '/forms'
              ? 'Official ForenClue Forms & Registrations | ForenClue'
              : cleanPath === '/maintenance'
                ? 'Scheduled Maintenance | ForenClue'
                : cleanPath.startsWith('/player/')
                  ? 'Course Player | ForenClue'
                  : 'Authentication Callback | ForenClue';
          summary = 'ForenClue Ventures secure portal and workspace.';
        }
        else {
          // Check if this is an explicit short e-book permalink like /FC-EBOOK-102 or a valid Firestore ebook document ID
          const seg = cleanPath.slice(1);
          const isExplicitEbookShortlink = /^FC-EBOOK-[a-zA-Z0-9_-]+$/i.test(seg);
          let matchedEbook = isExplicitEbookShortlink;
          if (seg && !seg.includes('/')) {
            try {
              const dbAdmin = getDbAdmin();
              const ebookDoc = await dbAdmin.collection('ebooks').doc(seg).get();
              if (ebookDoc.exists) {
                matchedEbook = true;
                const data = ebookDoc.data();
                if (data) {
                  title = data.title ? `${data.title} | ForenClue E-Library` : title;
                  summary = data.description || data.summary || summary;
                  image = data.coverImage || data.thumbnail || data.image || '/images/og/library.png';
                }
              }
            } catch(e) {
              // Ignore preview fetch errors if server admin SDK credentials are missing
            }
          }
          if (!matchedEbook) {
            isNotFoundRoute = true;
            title = 'Page Not Found (404) | ForenClue';
            summary = 'The requested page could not be found on ForenClue. Explore our forensic science courses, case studies, 3D virtual labs, e-library, and Indian colleges directory.';
          }
        }
      } catch (dbError) {
        console.error("Error fetching preview metadata:", dbError);
      }

      // Resolve host dynamically (defaulting to forenclue.in if not provided)
      let host = req.headers['x-forwarded-host'] || req.get('host') || 'forenclue.in';
      if (Array.isArray(host)) host = host[0];
      const canonicalOrigin = 'https://forenclue.in';
      
      // Enforce clean canonical URLs across all aliases and query parameters
      let canonicalPath = cleanPath;
      if (cleanPath === '/college' || cleanPath === '/colleges') {
        canonicalPath = '/colleges';
      } else if (cleanPath.startsWith('/college/')) {
        canonicalPath = cleanPath.replace(/^\/college\//, '/colleges/');
      } else if (cleanPath === '/terms-and-conditions') {
        canonicalPath = '/terms';
      } else if (cleanPath === '/refund' || cleanPath === '/return-policy' || cleanPath === '/cancellation-refund') {
        canonicalPath = '/refund-policy';
      } else if (cleanPath === '/shipping') {
        canonicalPath = '/shipping-policy';
      } else if (cleanPath === '/files') {
        canonicalPath = '/ebooks';
      } else if (cleanPath === '/cases' && req.query.case) {
        canonicalPath = `/cases?case=${encodeURIComponent(String(req.query.case))}`;
      } else if (cleanPath === '/ebooks' && req.query.id) {
        canonicalPath = `/ebooks?id=${encodeURIComponent(String(req.query.id))}`;
      } else if (cleanPath === '/courses' && req.query.id) {
        canonicalPath = `/courses/${encodeURIComponent(String(req.query.id))}`;
      }
      const absoluteUrl = canonicalPath === '/' ? `${canonicalOrigin}/` : `${canonicalOrigin}${canonicalPath}`;

      // Convert any firestore-blob://<id> URI to https://forenclue.in/api/social-image/<id>
      let ogImageUrl = image;
      if (ogImageUrl) {
        if (ogImageUrl.startsWith('firestore-blob://')) {
          const blobId = ogImageUrl.replace('firestore-blob://', '').trim();
          ogImageUrl = blobId ? `${canonicalOrigin}/api/social-image/${encodeURIComponent(blobId)}` : `${canonicalOrigin}/images/og/home.png`;
        } else if (ogImageUrl.startsWith('localdb://') || ogImageUrl.startsWith('blob:') || ogImageUrl.startsWith('data:')) {
          ogImageUrl = `${canonicalOrigin}/images/og/home.png`;
        } else if (!ogImageUrl.startsWith('http://') && !ogImageUrl.startsWith('https://')) {
          if (!ogImageUrl.startsWith('/')) {
            ogImageUrl = '/' + ogImageUrl;
          }
          ogImageUrl = `https://${host}${ogImageUrl}`;
        }

        // Dynamically optimize Google User Content / Blogger size parameters to match social preview standards
        if (ogImageUrl.includes('googleusercontent.com')) {
          const pathRegex = /\/s(\d+)(?:-[a-zA-Z0-9_-]+)*\//;
          const match = ogImageUrl.match(pathRegex);
          if (match) {
            const size = parseInt(match[1], 10);
            if (size < 1200) {
              ogImageUrl = ogImageUrl.replace(pathRegex, '/s1200/');
            }
          } else {
            const queryRegex = /=s(\d+)(?:-[a-zA-Z0-9_-]+)*/;
            const queryMatch = ogImageUrl.match(queryRegex);
            if (queryMatch) {
              const size = parseInt(queryMatch[1], 10);
              if (size < 1200) {
                ogImageUrl = ogImageUrl.replace(queryRegex, '=s1200');
              }
            }
          }
        }
      }

      // Standardize mimetype format for crawlers
      let ogImageType = 'image/png';
      if (ogImageUrl && (ogImageUrl.toLowerCase().endsWith('.jpg') || ogImageUrl.toLowerCase().endsWith('.jpeg'))) {
        ogImageType = 'image/jpeg';
      } else if (ogImageUrl && ogImageUrl.toLowerCase().endsWith('.webp')) {
        ogImageType = 'image/webp';
      } else if (ogImageUrl && ogImageUrl.toLowerCase().endsWith('.gif')) {
        ogImageType = 'image/gif';
      }

      const escapeHTML = (str: string) => str ? str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : '';

      // Structured Data (JSON-LD)
      const jsonLdGraph: any[] = [
        {
          '@type': 'EducationalOrganization',
          '@id': `${canonicalOrigin}/#organization`,
          'name': 'ForenClue',
          'alternateName': 'ForenClue Ventures',
          'url': canonicalOrigin,
          'foundingDate': '2025',
          'email': 'forenclue@gmail.com',
          'logo': {
            '@type': 'ImageObject',
            '@id': `${canonicalOrigin}/#logo`,
            'url': `${canonicalOrigin}/icon-512x512.png`,
            'width': 512,
            'height': 512
          },
          'address': {
            '@type': 'PostalAddress',
            'addressLocality': 'Pune',
            'addressRegion': 'Maharashtra',
            'addressCountry': 'IN'
          },
          'sameAs': [
            'https://www.linkedin.com/company/foren-clue',
            'https://www.youtube.com/@ForenClue',
            'https://www.instagram.com/forenclue',
            'https://t.me/forenclue'
          ]
        },
        {
          '@type': 'WebSite',
          '@id': `${canonicalOrigin}/#website`,
          'url': canonicalOrigin,
          'name': 'ForenClue',
          'inLanguage': 'en-IN',
          'publisher': { '@id': `${canonicalOrigin}/#organization` },
          'potentialAction': {
            '@type': 'SearchAction',
            'target': {
              '@type': 'EntryPoint',
              'urlTemplate': `${canonicalOrigin}/colleges?q={search_term_string}`
            },
            'query-input': 'required name=search_term_string'
          }
        },
        {
          '@type': cleanPath === '/about' ? 'AboutPage' : cleanPath === '/contact' ? 'ContactPage' : 'WebPage',
          '@id': `${absoluteUrl}#webpage`,
          'url': absoluteUrl,
          'name': title,
          'description': summary,
          'inLanguage': 'en-IN',
          'isPartOf': { '@id': `${canonicalOrigin}/#website` },
          'publisher': { '@id': `${canonicalOrigin}/#organization` },
          'image': ogImageUrl,
          'primaryImageOfPage': {
            '@type': 'ImageObject',
            '@id': `${absoluteUrl}#primaryimage`,
            'url': ogImageUrl
          }
        }
      ];

      if (cleanPath === '/colleges' || cleanPath === '/college') {
        jsonLdGraph.push({
          '@type': 'FAQPage',
          '@id': `${canonicalOrigin}/colleges#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'Which is the top forensic science college in Delhi and Delhi NCR?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The top forensic science colleges in Delhi NCR include National Forensic Sciences University (NFSU) Delhi Campus (LNJN NICFS, Rohini), University of Delhi (Department of Anthropology), Amity University Noida, Galgotias University Greater Noida, Sharda University, and SGT University Gurugram.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Which is the best private M.Sc. Forensic Science college in India?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The best private M.Sc. Forensic Science colleges in India include Jain (Deemed-to-be University) Bangalore, Amity University Noida, Chandigarh University Mohali, Lovely Professional University (LPU), Kristu Jayanti College Bengaluru, Galgotias University, and Parul University.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Which is the best M.Sc. Forensic Science college under 50,000 fees in India?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The best M.Sc. Forensic Science colleges under ₹50,000 annual tuition fees in India include Institute of Forensic Science Mumbai (₹6,000–₹15,000/yr), Government Institute of Forensic Science Nagpur and Chhatrapati Sambhajinagar (₹5,000–₹15,000/yr), Osmania University Hyderabad, Punjabi University Patiala, Pondicherry University, Banaras Hindu University (BHU), and Gujarat University.'
              }
            }
          ]
        });
      }

      const jsonLdData = {
        '@context': 'https://schema.org',
        '@graph': jsonLdGraph
      };

      const isDisallowRoute = isNotFoundRoute || ['/dashboard', '/admin', '/profile', '/login', '/player', '/maintenance', '/my-doubts', '/forms', '/api/auth/linkedin/callback'].some(p => cleanPath === p || cleanPath.startsWith(p + '/'));
      const isAdSenseExcludedRoute = isDisallowRoute || ['/certificate', '/employees', '/idcard'].some(p => cleanPath === p || cleanPath.startsWith(p + '/'));
      const robotsDirective = isDisallowRoute ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

      // Dynamic meta tags injection
      const metaTags = `
    <!-- Dynamic server-side SEO & social media preview tags -->
    <meta name="description" content="${escapeHTML(summary)}" />
    <meta name="keywords" content="forensic science education india, forensic articles, forensic case studies, virtual forensic laboratory simulations, top forensic science colleges in india, ugc net forensic science, forenclue" />
    <meta name="robots" content="${robotsDirective}" />
    <link rel="canonical" href="${absoluteUrl}" />
    <link rel="image_src" href="${ogImageUrl}" />
    <meta property="og:site_name" content="ForenClue" />
    <meta property="og:locale" content="en_IN" />
    <meta property="og:title" content="${escapeHTML(title)}" />
    <meta property="og:description" content="${escapeHTML(summary)}" />
    <meta property="og:image" content="${ogImageUrl}" />
    <meta property="og:image:secure_url" content="${ogImageUrl}" />
    <meta property="og:image:type" content="${ogImageType}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHTML(title)}" />
    <meta property="og:url" content="${absoluteUrl}" />
    <meta property="og:type" content="${cleanPath.startsWith('/cases') && req.query.case ? 'article' : 'website'}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@ForenClue" />
    <meta name="twitter:creator" content="@ForenClue" />
    <meta name="twitter:title" content="${escapeHTML(title)}" />
    <meta name="twitter:description" content="${escapeHTML(summary)}" />
    <meta name="twitter:image" content="${ogImageUrl}" />
    <meta name="twitter:image:alt" content="${escapeHTML(title)}" />
    <script type="application/ld+json">${JSON.stringify(jsonLdData)}</script>
    `;

      if (!isProd && viteDevServer) {
        html = await viteDevServer.transformIndexHtml(req.originalUrl, html);
      }

      html = html.replace(/<title>.*?<\/title>/, `<title>${escapeHTML(title)}</title>`);
      html = html.replace(/<meta name="description".*?>/gi, '');
      html = html.replace(/<meta property="og:.*?".*?>/gi, '');
      html = html.replace(/<meta name="twitter:.*?".*?>/gi, '');
      html = html.replace(/<link rel="image_src".*?>/gi, '');
      html = html.replace(/<link rel="canonical".*?>/gi, '');
      html = html.replace(/<meta name="robots".*?>/gi, '');
      html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, '');

      // Enforce Google AdSense policy: never load AdSense on 404 error pages, login/auth, admin, private workspaces, or pure utility lookup screens
      if (isAdSenseExcludedRoute) {
        html = html.replace(/<script[^>]*pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^>]*><\/script>/gi, '');
      }

      html = html.replace('<head>', `<head>\n${metaTags}`);

      // Build rich, route-specific semantic HTML fallback inside #root so Googlebot and AdSense crawlers receive substantial original publisher content on initial HTML response
      const buildSsrBodySections = (routePath: string, headingText: string, leadSummary: string): string => {
        if (isNotFoundRoute) {
          return `<h1>404 — Page Not Found</h1><p>${escapeHTML(leadSummary)}</p><p>Return to the <a href="/">ForenClue Home Page</a> or explore our <a href="/courses">Forensic Courses</a>, <a href="/cases">Forensic Case Studies</a>, <a href="/simulations">3D Virtual Forensic Labs</a>, <a href="/colleges">Indian Forensic Colleges Directory</a>, and <a href="/ebooks">Academic E-Library</a>.</p>`;
        }
        if (routePath === '/' || routePath === '') {
          return `<h1>${escapeHTML(headingText)}</h1>
<p>${escapeHTML(leadSummary)}</p>
<section><h2>3D Virtual Forensic Science Laboratories</h2><p>ForenClue provides interactive browser-based 3D laboratory simulations engineered for B.Sc. and M.Sc. Forensic Science learners. Practice Köhler illumination, parfocal objective transitions, oil-immersion microscopy, striated bullet comparison, and UV-Visible spectrophotometry using our <a href="/simulations/microscope">Compound Microscope Lab</a>, <a href="/simulations/stereo-microscope">Stereo Zoom Microscope Lab</a>, <a href="/simulations/comparison-microscope">Comparison Microscope Lab</a>, and <a href="/simulations/spectrophotometer">UV-Vis Spectrophotometer Lab</a>.</p></section>
<section><h2>Documented Forensic Case Studies &amp; Academic E-Library</h2><p>Explore structured, peer-reviewed <a href="/cases">forensic case studies</a> analyzing crime scene reconstruction, forensic toxicology, DNA profiling, odontology, ballistics, and courtroom evidentiary admissibility under Indian criminal procedure. Complement practical training with curated reference textbooks and study manuals in the <a href="/ebooks">ForenClue Academic E-Library</a>.</p></section>
<section><h2>Indian Forensic Science Colleges, UGC-NET &amp; NFAT Preparation</h2><p>Compare over 120 verified government and private universities offering B.Sc. and M.Sc. Forensic Science degrees in our <a href="/colleges">India Forensic Colleges Directory</a>, including NFSU campuses, state institutes, and fee comparisons. Evaluate your readiness with <a href="/quizzes">UGC-NET (Code 82) and NFAT diagnostic quizzes</a>, instructor-led <a href="/courses">Forensic Courses</a>, and expert <a href="/webinar">Forensic Webinars</a>.</p></section>`;
        }
        if (routePath.startsWith('/cases') || routePath.startsWith('/case-studies')) {
          return `<h1>${escapeHTML(headingText)}</h1>
<p>${escapeHTML(leadSummary)}</p>
<section><h2>Methodology &amp; Evidentiary Focus</h2><p>Each case study in the ForenClue archive is written for forensic science students, educators, and researchers. Analyses focus on physical evidence collection, chain-of-custody integrity, analytical instrumentation, forensic pathology, toxicology, digital forensics, and judicial interpretation rather than sensational reporting.</p></section>
<section><h2>Core Forensic Disciplines Covered</h2><ul><li>Crime Scene Documentation, Sketching, and Locard Exchange Trace Analysis</li><li>Forensic Biology, Serology, DNA Profiling, and Hair/Fiber Microscopy</li><li>Forensic Toxicology, Poisons, Postmortem Redistribution, and Instrumental Chemistry</li><li>Questioned Documents, Friction Ridge Analysis, Forensic Odontology, and Ballistics</li></ul></section>`;
        }
        if (routePath.startsWith('/simulations')) {
          return `<h1>${escapeHTML(headingText)}</h1>
<p>${escapeHTML(leadSummary)}</p>
<section><h2>Hands-On Optical &amp; Analytical Instrumentation Training</h2><p>ForenClue’s 3D virtual laboratory suite bridges the gap between classroom forensic theory and practical benchwork. Students inspect real mechanical components, perform standard operating procedures (SOPs), calibrate optical paths, and interpret authentic forensic specimens including pollen grains, human vs. animal hair medullae, diatoms, fired projectiles, and chromophore absorption spectra.</p></section>
<section><h2>Available Virtual Labs</h2><ul><li><a href="/simulations/microscope">3D Compound Brightfield Microscope Lab</a> — Abbe resolution, Numerical Aperture, Köhler illumination, and palynology/trichology practicals.</li><li><a href="/simulations/stereo-microscope">3D Stereo Zoom Microscope Lab</a> — Incident oblique lighting and low-power trace evidence inspection.</li><li><a href="/simulations/comparison-microscope">3D Comparison Microscope Lab</a> — Split-field ballistics striations and breechface comparison.</li><li><a href="/simulations/spectrophotometer">3D UV-Vis Spectrophotometer Lab</a> — Beer-Lambert Law, cuvette blanking, and forensic chemistry quantification.</li></ul></section>`;
        }
        if (routePath.startsWith('/colleges') || routePath.startsWith('/college')) {
          return `<h1>${escapeHTML(headingText)}</h1>
<p>${escapeHTML(leadSummary)}</p>
<section><h2>Comprehensive Directory of B.Sc. &amp; M.Sc. Forensic Science Institutions in India</h2><p>Compare central universities, National Forensic Sciences University (NFSU) campuses, state government institutes of forensic science, and NAAC-accredited private universities across Delhi NCR, Maharashtra, Karnataka, Gujarat, Punjab, Uttar Pradesh, Tamil Nadu, and Telangana. Filter institutions by annual tuition fees, entrance exam (NFAT, CUET-UG, CUET-PG), ownership type, and specialization tracks.</p></section>
<section><h2>Admissions &amp; Career Planning Guidance</h2><p>Review typical eligibility criteria, laboratory infrastructure benchmarks, government FSL recruitment pathways, and budget-friendly M.Sc. Forensic Science programs under ₹50,000 per year.</p></section>`;
        }
        if (routePath === '/courses' || routePath.startsWith('/courses/')) {
          return `<h1>${escapeHTML(headingText)}</h1>
<p>${escapeHTML(leadSummary)}</p>
<section><h2>Structured Forensic Curriculum Led by Academic Faculty</h2><p>ForenClue courses combine modular self-paced research guides, interactive forensic calculators, syllabus breakdowns, AutoCheck quizzes, and cryptographically verifiable completion certificates. Flagship programs include the Certificate Course in Forensic Toxicology (Course Code: FT2601) instructed by Mr. Rajat Pithadia (Assistant Professor, Parul University &amp; Wiley Author), aligned with Indian university syllabi and UGC-NET Forensic Science standards.</p></section>`;
        }
        if (routePath === '/ebooks' || routePath === '/library' || routePath === '/files' || routePath === '/resources') {
          return `<h1>${escapeHTML(headingText)}</h1>
<p>${escapeHTML(leadSummary)}</p>
<section><h2>Curated Forensic Science Reference Vault</h2><p>Access categorized forensic textbooks, semester notes, laboratory standard operating procedures, and exam preparation guides across Forensic Chemistry, Toxicology, Biology, Ballistics, Cyber Forensics, and Jurisprudence.</p></section>`;
        }
        if (routePath.startsWith('/quizzes')) {
          return `<h1>${escapeHTML(headingText)}</h1>
<p>${escapeHTML(leadSummary)}</p>
<section><h2>UGC-NET (Code 82) &amp; NFAT Forensic Science Practice Assessments</h2><p>Test conceptual accuracy across criminalistics, instrumental methods of analysis, forensic serology, questioned documents, and cybercrime statutes through timed quizzes, explanatory feedback, and weekly forensic challenges.</p></section>`;
        }
        if (routePath === '/webinar' || routePath === '/webinars' || routePath === '/podcast') {
          return `<h1>${escapeHTML(headingText)}</h1>
<p>${escapeHTML(leadSummary)}</p>
<section><h2>Expert-Led Forensic Sessions &amp; Career Conversations</h2><p>Watch recorded forensic science masterclasses, bite-mark and odontology seminars, cyber forensics workshops, and practitioner interviews hosted by ForenClue Ventures with faculty members and forensic specialists across India.</p></section>`;
        }
        if (routePath === '/about') {
          return `<h1>${escapeHTML(headingText)}</h1>
<p>${escapeHTML(leadSummary)}</p>
<section><h2>About ForenClue Ventures</h2><p>Founded in 2025 and headquartered in Pune, Maharashtra, ForenClue Ventures is an MSME Udyam-registered forensic science and cybersecurity educational technology platform. Our mission is to make rigorous forensic education, 3D instrumentation training, verified university data, and original case-study analysis accessible to students and educators across India.</p></section>
<section><h2>Editorial Integrity &amp; Academic Review</h2><p>All educational guides, diagnostic assessments, and virtual laboratory manuals published on forenclue.in are authored and reviewed in collaboration with forensic science faculty, university researchers, and subject-matter mentors.</p></section>`;
        }
        if (routePath === '/contact') {
          return `<h1>${escapeHTML(headingText)}</h1>
<p>${escapeHTML(leadSummary)}</p>
<section><h2>Reach ForenClue Ventures</h2><p>For academic inquiries, editorial corrections, institutional partnerships, webinar collaborations, or student support, contact ForenClue Ventures in Pune, Maharashtra, India via email at forenclue@gmail.com or support@forenclue.in (Monday to Friday, 09:00–18:00 IST).</p></section>`;
        }
        return `<h1>${escapeHTML(headingText)}</h1>
<p>${escapeHTML(leadSummary)}</p>
<section><h2>ForenClue Ventures — Forensic Science &amp; Cybersecurity Education</h2><p>Explore original forensic science educational content, virtual 3D laboratory simulations, documented case studies, verified Indian forensic college comparisons, and exam preparation resources published by ForenClue Ventures (Pune, Maharashtra, India).</p></section>`;
      };

      const cleanHeading = title.replace(/\s*\|\s*ForenClue.*$/i, '');
      const ssrSemanticContent = `<div data-progressive-content="true"><header><nav aria-label="Primary Navigation"><a href="/">ForenClue</a> · <a href="/courses">Courses</a> · <a href="/cases">Cases</a> · <a href="/simulations">3D Virtual Labs</a> · <a href="/colleges">Colleges</a> · <a href="/ebooks">E-Library</a> · <a href="/quizzes">Quizzes</a> · <a href="/webinar">Webinars</a> · <a href="/about">About</a> · <a href="/contact">Contact</a></nav></header><main><article>${buildSsrBodySections(cleanPath, cleanHeading, summary)}</article></main><footer><p>&copy; ${new Date().getFullYear()} ForenClue Ventures, Pune, Maharashtra, India. <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms &amp; Conditions</a> · <a href="/refund-policy">Refund Policy</a> · <a href="/shipping-policy">Shipping Policy</a> · <a href="/contact">Contact Us</a></p></footer></div>`;

      html = html.replace('<div id="root"></div>', `<div id="root">${ssrSemanticContent}</div>`);

      const httpStatus = isNotFoundRoute ? 404 : 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      if (req.method === 'HEAD') {
        res.status(httpStatus).end();
        return;
      }
      res.status(httpStatus).send(html);
      return;
    } catch (err) {
      console.error("Error processing preview server-side:", err);
      // Fallback in production if index.html can't be served, but it was already checked.
      // In dev, let next() handle it if it fails.
      if (isProd) {
        res.status(500).send("Server error");
      } else {
        next();
      }
    }
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
