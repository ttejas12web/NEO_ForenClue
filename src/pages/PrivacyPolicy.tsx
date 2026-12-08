import { Shield, Lock, Eye, RefreshCw, UserCheck, AlertTriangle, Building2, Mail, Clock } from 'lucide-react';
import { SEO } from '@/components/layout/SEO';
import { Link } from 'react-router-dom';

export default function PrivacyPolicy() {
  return (
    <div className="py-20 px-4 max-w-4xl mx-auto">
      <SEO 
        title="Privacy Policy"
        description="ForenClue Ventures Privacy Policy. Learn how we collect, use, share, protect, and process your personal data under the laws of India on https://forenclue.in."
        keywords="forenclue privacy policy, forenclue ventures data protection, grievance officer, data retention, indian privacy laws"
        canonicalPath="/privacy"
      />

      <div className="text-center mb-16">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-warning/10 border border-warning/20 mb-6 shadow-[0_0_30px_rgba(255,165,0,0.2)]">
          <Shield className="text-warning" size={32} />
        </div>
        <h1 className="text-4xl md:text-5xl font-heading font-black mb-4 uppercase tracking-tight">
          Privacy <span className="text-warning">Policy</span>
        </h1>
        <p className="text-text-muted text-sm max-w-2xl mx-auto">
          Official Privacy Policy of ForenClue Ventures (&quot;Platform Owner&quot;, &quot;we&quot;, &quot;our&quot;, &quot;us&quot;) for the Platform <a href="https://forenclue.in" className="text-warning hover:underline font-medium">https://forenclue.in</a>
        </p>
      </div>

      <div className="space-y-10 text-base text-text-muted leading-relaxed">
        
        {/* 1. Introduction */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 relative overflow-hidden rounded-xl space-y-4">
          <div className="absolute top-0 right-0 w-32 h-32 bg-warning/5 rounded-full blur-[50px] -z-10"></div>
          <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">
            1. Introduction
          </h2>
          <p className="text-sm">
            This Privacy Policy describes how <strong>ForenClue Ventures</strong> and its affiliates (collectively &quot;ForenClue Ventures, we, our, us&quot;) collect, use, share, protect or otherwise process your information/ personal data through our website <a href="https://forenclue.in" className="text-warning hover:underline font-medium">https://forenclue.in</a> (hereinafter referred to as <strong>Platform</strong>).
          </p>
          <p className="text-sm">
            Please note that you may be able to browse certain sections of the Platform without registering with us. We do not offer any product/service under this Platform outside India and your personal data will primarily be stored and processed in India. By visiting this Platform, providing your information or availing any product/service offered on the Platform, you expressly agree to be bound by the terms and conditions of this Privacy Policy, the Terms of Use and the applicable service/product terms and conditions, and agree to be governed by the laws of India including but not limited to the laws applicable to data protection and privacy. If you do not agree please do not use or access our Platform.
          </p>
        </section>

        {/* 2. Collection */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 rounded-xl space-y-4">
          <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">
            2. Collection of Personal Data
          </h2>
          <p className="text-sm">
            We collect your personal data when you use our Platform, services or otherwise interact with us during the course of our relationship and related information provided from time to time.
          </p>
          <div className="space-y-3 text-sm">
            <p>
              <strong>Data Provided During Registration:</strong> Some of the information that we may collect includes personal data provided during sign-up, course enrollment, webinar registration, or certification requests on our Platform—such as your full name, email address, phone number, academic institution, degree program, and shipping address (only when ordering physical study materials or kits).
            </p>
            <p>
              <strong>Payment &amp; Billing Data:</strong> When you enroll in paid courses, workshops, or educational products, payment processing is securely handled by RBI-compliant payment gateways (such as Razorpay). ForenClue Ventures does not store your full credit/debit card numbers, CVV, UPI PINs, or net-banking credentials on its servers.
            </p>
            <p>
              <strong>Usage, Learning Progress &amp; Analytical Data:</strong> We collect non-intrusive learning progress metrics (such as completed course modules, quiz scores, virtual laboratory progress, and saved e-books) along with aggregated analytics data (browser type, pages visited, and session diagnostics) to improve our forensic learning platform. When you interact with integrated third-party services (such as Google Authentication or payment gateways), their respective privacy policies govern the data they process directly.
            </p>
          </div>

          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle size={14} className="shrink-0" />
              Anti-Fraud & Credential Security Advisory:
            </p>
            <p>
              If you receive an email or a call from a person/association claiming to be ForenClue Ventures seeking any personal data like debit/credit card PIN, net-banking or mobile banking password, we request you to never provide such information. If you have already revealed such information, report it immediately to an appropriate law enforcement agency.
            </p>
          </div>
        </section>

        {/* 3. Usage */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 rounded-xl space-y-4">
          <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">
            3. Usage of Information
          </h2>
          <p className="text-sm">
            We use personal data to provide the services you request. To the extent we use your personal data to market to you, we will provide you the ability to opt-out of such uses. We use your personal data to:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-sm text-text-main">
            <li>Deliver enrolled courses, virtual 3D laboratory simulations, diagnostic quizzes, webinars, and e-library access.</li>
            <li>Issue and publicly verify digital course completion certificates and campus ambassador credentials.</li>
            <li>Enhance learner experience, provide academic support, and resolve user inquiries.</li>
            <li>Troubleshoot technical issues and maintain Platform reliability and security.</li>
            <li>Inform you about new forensic workshops, academic resources, webinar schedules, and platform updates (with opt-out control).</li>
            <li>Personalise learning recommendations and track quiz or course progress.</li>
            <li>Detect and protect against unauthorized access, academic credential forgery, fraud, or abuse.</li>
            <li>Enforce our Terms of Use and conduct anonymised educational quality analysis.</li>
          </ul>
          <p className="text-xs text-text-muted">
            You understand that your access to these products/services may be affected in the event permission is not provided to us.
          </p>
        </section>

        {/* 4. Sharing */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 rounded-xl space-y-4">
          <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">
            4. Sharing of Personal Data
          </h2>
          <p className="text-sm">
            We may share your personal data internally within our group entities, our other corporate entities, and affiliates to provide you access to the services and products offered by them. These entities and affiliates may market to you as a result of such sharing unless you explicitly opt-out.
          </p>
          <p className="text-sm">
            We do not sell or rent your personal data to third parties. We may share limited personal data only with trusted infrastructure and educational service providers—such as cloud hosting and authentication providers (Firebase / Google Cloud), payment gateway processors (Razorpay), email delivery services, and courier partners (strictly when dispatching physical forensic study kits)—solely to deliver the services you requested, comply with legal obligations, enforce our Terms of Use, or prevent fraudulent activity.
          </p>
          <p className="text-sm">
            We may disclose personal and sensitive personal data to government agencies or other authorised law enforcement agencies if required to do so by law or in the good faith belief that such disclosure is reasonably necessary to respond to subpoenas, court orders, or other legal process. We may disclose personal data to law enforcement offices, third party rights owners, or others in the good faith belief that such disclosure is reasonably necessary to: enforce our Terms of Use or Privacy Policy; respond to claims that an advertisement, posting or other content violates the rights of a third party; or protect the rights, property or personal safety of our users or the general public.
          </p>
        </section>

        {/* 5. Security Precautions */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 rounded-xl space-y-4">
          <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">
            5. Security Precautions
          </h2>
          <p className="text-sm">
            To protect your personal data from unauthorised access or disclosure, loss or misuse we adopt reasonable security practices and procedures. Once your information is in our possession or whenever you access your account information, we adhere to our security guidelines to protect it against unauthorised access and offer the use of a secure server.
          </p>
          <p className="text-sm">
            However, the transmission of information is not completely secure for reasons beyond our control. By using the Platform, the users accept the security implications of data transmission over the internet and the World Wide Web which cannot always be guaranteed as completely secure, and therefore, there would always remain certain inherent risks regarding use of the Platform. Users are responsible for ensuring the protection of login and password records for their account.
          </p>
        </section>

        {/* 6. Data Deletion and Retention */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 rounded-xl space-y-4">
          <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">
            6. Data Deletion and Retention
          </h2>
          <p className="text-sm">
            You have an option to delete your account by visiting your profile and settings on our Platform; this action would result in you losing all information related to your account. You may also write to us at the contact information provided below to assist you with these requests.
          </p>
          <p className="text-sm">
            We may temporarily delay account deletion only where necessary to resolve an active grievance, verify a pending payment dispute, or comply with mandatory statutory record-keeping under Indian law. Once deleted, your personal account data is removed from active systems, while anonymised analytical data and publicly issued credential verification logs (where legally required) may be retained. We retain personal data only for as long as necessary to provide our educational services or as required under applicable law.
          </p>
        </section>

        {/* 7. Your Rights & Consent */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 rounded-xl space-y-4">
          <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">
            7. Your Rights & Consent
          </h2>
          <p className="text-sm">
            <strong>Your Rights:</strong> You may access, rectify, and update your personal data directly through the functionalities provided on the Platform.
          </p>
          <p className="text-sm">
            <strong>Consent:</strong> By visiting our Platform or by providing your information, you consent to the collection, use, storage, disclosure and otherwise processing of your information on the Platform in accordance with this Privacy Policy. If you disclose to us any personal data relating to other people, you represent that you have the authority to do so and permit us to use the information in accordance with this Privacy Policy.
          </p>
          <p className="text-sm">
            When you register on the Platform or opt in to academic notifications, you consent to ForenClue Ventures contacting you via email, WhatsApp, or SMS strictly for course access updates, webinar reminders, certificate issuance, and support responses specified in this Privacy Policy. You may unsubscribe from non-essential communications at any time.
          </p>
          <div className="p-4 bg-base/50 rounded-lg border border-black/5 dark:border-white/5 text-sm space-y-2">
            <h3 className="font-bold text-text-main">Consent Withdrawal Process:</h3>
            <p>
              You have an option to withdraw your consent that you have already provided by writing to the Grievance Officer at the contact information provided below. Please mention <strong>&quot;Withdrawal of consent for processing personal data&quot;</strong> in the subject line of your communication. We may verify such requests before acting on our request. However, please note that your withdrawal of consent will not be retrospective and will be in accordance with the Terms of Use, this Privacy Policy, and applicable laws. In the event you withdraw consent given to us under this Privacy Policy, we reserve the right to restrict or deny the provision of our services for which we consider such information to be necessary.
            </p>
          </div>
          <p className="text-sm">
            <strong>Changes to this Privacy Policy:</strong> Please check our Privacy Policy periodically for changes. We may update this Privacy Policy to reflect changes to our information practices. We may alert / notify you about the significant changes to the Privacy Policy, in the manner as may be required under applicable laws.
          </p>
        </section>

        {/* 8. Grievance Officer & Contact Information */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 rounded-xl space-y-6">
          <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">
            8. Grievance Officer & Contact Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="p-5 bg-base/50 rounded-xl border border-black/5 dark:border-white/5 space-y-3">
              <h3 className="font-bold text-warning uppercase text-xs tracking-wider flex items-center gap-1.5">
                <Building2 size={16} /> Grievance Officer
              </h3>
              <div className="space-y-1 text-text-main text-xs">
                <p><strong>Name of Office:</strong> Grievance Officer</p>
                <p><strong>Designation:</strong> Legal & Compliance Officer</p>
                <p><strong>Company:</strong> ForenClue Ventures</p>
                <p><strong>Registered Address:</strong> Pune, Maharashtra, India</p>
                <p><strong>Email:</strong> <a href="mailto:support@forenclue.in" className="text-warning hover:underline">support@forenclue.in</a></p>
              </div>
            </div>

            <div className="p-5 bg-base/50 rounded-xl border border-black/5 dark:border-white/5 space-y-3">
              <h3 className="font-bold text-warning uppercase text-xs tracking-wider flex items-center gap-1.5">
                <Clock size={16} /> Customer Support & Working Hours
              </h3>
              <div className="space-y-1 text-text-main text-xs">
                <p><strong>Operating Days:</strong> Monday – Friday</p>
                <p><strong>Operating Hours:</strong> 09:00 – 18:00 IST</p>
                <p><strong>Direct Inquiries:</strong> <a href="mailto:forenclue@gmail.com" className="text-warning hover:underline">forenclue@gmail.com</a></p>
                <p><strong>Website:</strong> <a href="https://forenclue.in" className="text-warning hover:underline">https://forenclue.in</a></p>
              </div>
            </div>
          </div>
        </section>

        {/* 9. Google API Services Limited Use & DMCA */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 rounded-xl space-y-4">
          <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">
            9. Google API Services & DMCA Compliance
          </h2>
          <p className="text-sm">
            ForenClue&apos;s use and transfer to any other app of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" className="text-warning hover:underline">Google API Services User Data Policy</a>, including the Limited Use requirements. We do not use Google user data for advertising, nor do we transfer or sell user profiles to third parties.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-black/5 dark:border-white/5">
            <span className="text-xs text-text-muted">Registered with DMCA.com for digital asset copyright protection.</span>
            <a href="https://www.dmca.com/r/8eqg90g" target="_blank" rel="noopener noreferrer">
              <img 
                src="https://images.dmca.com/Badges/DMCA_logo-grn-btn120w.png?ID=cf5061f2-85e0-4a93-981a-645cfa86336c" 
                alt="DMCA.com Protection Status" 
                className="h-7 w-auto"
              />
            </a>
          </div>
        </section>

        {/* 10. Google AdSense, DoubleClick DART Cookies & Third-Party Advertising Disclosures */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 rounded-xl space-y-4">
          <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">
            10. Google AdSense, DoubleClick Cookies &amp; Third-Party Advertising Disclosures
          </h2>
          <p className="text-sm leading-relaxed">
            <strong>Third-Party Advertising &amp; Google AdSense:</strong> We use Google AdSense and third-party advertising companies to serve advertisements when you visit our Platform (<a href="https://forenclue.in" className="text-warning hover:underline">https://forenclue.in</a>). Third-party vendors, including Google, use cookies (such as the Google DoubleClick DART cookie) and web beacons to serve ads based on a user&apos;s prior visits to this website or other websites on the internet.
          </p>
          <p className="text-sm leading-relaxed">
            <strong>Personalized &amp; Non-Personalized Ads:</strong> Google&apos;s use of advertising cookies enables Google and its partners to serve personalized and non-personalized advertisements to our users based on their visit to ForenClue and/or other sites across the Internet. These cookies collect non-personally identifiable browsing signals (such as pages visited, approximate geographic region, browser type, and device category) for frequency capping, aggregated ad reporting, and combating fraud and abuse.
          </p>
          <div className="p-4 bg-base/50 rounded-lg border border-black/5 dark:border-white/5 text-sm space-y-2">
            <h3 className="font-bold text-text-main">How to Opt Out of Personalized Advertising:</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-text-muted">
              <li>
                Users may opt out of personalized advertising by visiting <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer" className="text-warning hover:underline font-medium">Google Ads Settings (https://adssettings.google.com/)</a> or <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer" className="text-warning hover:underline font-medium">Google My Ad Center</a>.
              </li>
              <li>
                Alternatively, you can opt out of a third-party vendor&apos;s use of cookies for personalized advertising by visiting the Digital Advertising Alliance consumer choice portal at <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="text-warning hover:underline font-medium">www.aboutads.info/choices</a> or the Network Advertising Initiative opt-out page at <a href="https://optout.networkadvertising.org/" target="_blank" rel="noopener noreferrer" className="text-warning hover:underline font-medium">optout.networkadvertising.org</a>.
              </li>
              <li>
                You can also configure your web browser settings to block or delete third-party cookies at any time.
              </li>
            </ul>
          </div>
          <p className="text-sm leading-relaxed">
            Where required by applicable data protection laws (including GDPR/EEA/UK consent requirements and the Indian Digital Personal Data Protection Act, 2023), we request user consent before setting non-essential advertising or measurement cookies. Advertising cookies are strictly separate from information received through Google APIs; Google API user data is never used by ForenClue for advertising.
          </p>
        </section>

      </div>
    </div>
  );
}
