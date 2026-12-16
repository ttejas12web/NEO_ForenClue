import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  COLD_BOOT_PARTS,
  COLD_BOOT_SLOTS,
  ColdBootPartId,
  ColdBootPhase,
  ColdBootSlotId,
} from '@/data/coldBootRoomData';
import {
  buildColdBootLabScene,
  ColdBootSceneRefs,
  updateMonitorCanvas,
} from './coldBootGeometry';
import conceptFallbackImg from '@/assets/images/cold_boot_lab_concept_1797344393525.jpg';

export type CameraFocusPreset = 'overview' | 'room' | 'case' | 'monitor' | 'part';

interface ColdBootViewport3DProps {
  placedMap: Partial<Record<ColdBootSlotId, ColdBootPartId>>;
  selectedPartId: ColdBootPartId | null;
  heldPartId: ColdBootPartId | null;
  phase: ColdBootPhase;
  bootStep: number;
  cameraPreset: { mode: CameraFocusPreset; partId?: ColdBootPartId | null; seq: number };
  touchMoveDir: { x: number; z: number };
  onInspectPart: (partId: ColdBootPartId) => void;
  onStartHoldPart: (partId: ColdBootPartId) => void;
  onCancelHold: () => void;
  onAttemptPlace: (partId: ColdBootPartId, slotId: ColdBootSlotId) => void;
  onHoverSlotChange: (slotId: ColdBootSlotId | null) => void;
  onOpenCaseFile: () => void;
  onTriggerPowerOn: () => void;
  onWebglUnavailable: () => void;
}

// Module-scope preallocated math helpers (zero GC in animation loop)
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.12);
const _chassisPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.05);
const _lookTarget = new THREE.Vector3();

function computeYawPitch(from: THREE.Vector3, to: THREE.Vector3): { yaw: number; pitch: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const dist = Math.hypot(dx, dy, dz) || 1;
  return {
    yaw: Math.atan2(dx, -dz),
    pitch: Math.asin(THREE.MathUtils.clamp(dy / dist, -0.94, 0.94)),
  };
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function detectSoftwareWebGL(): { unavailable: boolean; isSoftwareGl: boolean } {
  if (typeof document === 'undefined') return { unavailable: true, isSoftwareGl: true };
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return { unavailable: true, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { unavailable: false, isSoftwareGl };
  } catch {
    return { unavailable: true, isSoftwareGl: true };
  }
}

export function ColdBootViewport3D({
  placedMap,
  selectedPartId,
  heldPartId,
  phase,
  bootStep,
  cameraPreset,
  touchMoveDir,
  onInspectPart,
  onStartHoldPart,
  onCancelHold,
  onAttemptPlace,
  onHoverSlotChange,
  onOpenCaseFile,
  onTriggerPowerOn,
  onWebglUnavailable,
}: ColdBootViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Sync latest React props into refs so the WebGL loop never tears down
  const stateRef = useRef({
    placedMap,
    selectedPartId,
    heldPartId,
    phase,
    bootStep,
    touchMoveDir,
  });
  stateRef.current = {
    placedMap,
    selectedPartId,
    heldPartId,
    phase,
    bootStep,
    touchMoveDir,
  };

  const callbacksRef = useRef({
    onInspectPart,
    onStartHoldPart,
    onCancelHold,
    onAttemptPlace,
    onHoverSlotChange,
    onOpenCaseFile,
    onTriggerPowerOn,
    onWebglUnavailable,
  });
  callbacksRef.current = {
    onInspectPart,
    onStartHoldPart,
    onCancelHold,
    onAttemptPlace,
    onHoverSlotChange,
    onOpenCaseFile,
    onTriggerPowerOn,
    onWebglUnavailable,
  };

  const sceneRefs = useRef<ColdBootSceneRefs | null>(null);
  const initialLook = computeYawPitch(
    new THREE.Vector3(0.04, 1.94, 2.58),
    new THREE.Vector3(0.04, 1.28, -0.15)
  );
  const cameraTargetsRef = useRef({
    pos: new THREE.Vector3(0.04, 1.94, 2.58),
    yaw: initialLook.yaw,
    pitch: initialLook.pitch,
    smoothYaw: initialLook.yaw,
    smoothPitch: initialLook.pitch,
  });

  // Update camera preset when user selects focus view or inspects a part
  useEffect(() => {
    const cam = cameraTargetsRef.current;
    const targetLook = new THREE.Vector3(0.04, 1.28, -0.15);

    if (cameraPreset.mode === 'overview') {
      cam.pos.set(0.04, 1.94, 2.58);
      targetLook.set(0.04, 1.28, -0.15);
    } else if (cameraPreset.mode === 'room') {
      cam.pos.set(0.0, 1.86, 3.88);
      targetLook.set(0.0, 1.56, -1.1);
    } else if (cameraPreset.mode === 'case') {
      cam.pos.set(0.68, 1.62, 1.38);
      targetLook.set(1.16, 1.26, 0.06);
    } else if (cameraPreset.mode === 'monitor') {
      cam.pos.set(-0.22, 1.56, 0.92);
      targetLook.set(-0.18, 1.48, -0.45);
    } else if (cameraPreset.mode === 'part' && cameraPreset.partId) {
      const part = COLD_BOOT_PARTS.find((p) => p.id === cameraPreset.partId);
      if (part) {
        const isPlaced = Object.values(stateRef.current.placedMap).includes(part.id);
        if (isPlaced) {
          cam.pos.set(0.68, 1.60, 1.32);
          targetLook.set(1.16, 1.28, 0.06);
        } else {
          const [bx, by, bz] = part.benchPosition;
          cam.pos.set(bx * 0.65 + 0.08, by + 0.68, bz + 1.02);
          targetLook.set(bx, by + 0.04, bz);
        }
      }
    }

    const angles = computeYawPitch(cam.pos, targetLook);
    cam.yaw = angles.yaw;
    cam.pitch = angles.pitch;
  }, [cameraPreset]);

  // Repaint monitor CanvasTexture & power LED whenever phase, placement count, or bootStep changes
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const placedCount = Object.keys(placedMap).length;
    updateMonitorCanvas(refs.monitorCanvas, refs.monitorTexture, phase, placedCount, bootStep);

    if (phase === 'booting' || phase === 'evidence_ready' || phase === 'completed') {
      refs.powerLedMat.color.setHex(0x22d3ee);
      refs.powerLedMat.emissive.setHex(0x22d3ee);
      refs.powerLedMat.emissiveIntensity = 1.6;
    } else if (phase === 'ready_to_boot') {
      refs.powerLedMat.color.setHex(0x34d399);
      refs.powerLedMat.emissive.setHex(0x10b981);
      refs.powerLedMat.emissiveIntensity = 1.0;
    } else {
      refs.powerLedMat.color.setHex(0x334155);
      refs.powerLedMat.emissive.setHex(0x000000);
      refs.powerLedMat.emissiveIntensity = 0;
    }
  }, [placedMap, phase, bootStep]);

  // Sync part parentage & target transforms when placedMap changes
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    for (const part of COLD_BOOT_PARTS) {
      const group = refs.partGroups[part.id];
      if (!group) continue;
      const isPlaced = placedMap[part.compatibleSlotId] === part.id;

      if (isPlaced) {
        if (group.parent !== refs.chassisGroup) {
          refs.chassisGroup.add(group);
        }
        group.position.set(
          part.installedPosition[0],
          part.installedPosition[1],
          part.installedPosition[2]
        );
        group.rotation.set(
          part.installedRotation[0],
          part.installedRotation[1],
          part.installedRotation[2]
        );
      } else if (stateRef.current.heldPartId !== part.id) {
        if (group.parent === refs.chassisGroup && refs.chassisGroup.parent) {
          refs.chassisGroup.parent.add(group);
        }
        group.position.set(part.benchPosition[0], part.benchPosition[1], part.benchPosition[2]);
        group.rotation.set(part.benchRotation[0], part.benchRotation[1], part.benchRotation[2]);
      }
    }
  }, [placedMap]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probe = detectSoftwareWebGL();
    if (probe.unavailable) {
      callbacksRef.current.onWebglUnavailable();
      return;
    }
    const isSoftwareGl = probe.isSoftwareGl;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070d18);
    scene.fog = new THREE.FogExp2(0x070d18, 0.028);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 45);
    camera.position.copy(cameraTargetsRef.current.pos);
    {
      const cam = cameraTargetsRef.current;
      _lookTarget.set(
        camera.position.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * 2.5,
        camera.position.y + Math.sin(cam.pitch) * 2.5,
        camera.position.z - Math.cos(cam.yaw) * Math.cos(cam.pitch) * 2.5
      );
      camera.lookAt(_lookTarget);
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Studio IBL reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // 3-Point Studio + Cool Cyan Overhead Task Lighting + Room Wall Wash
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(-2.2, 4.2, 2.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -2.6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const overheadCyan = new THREE.PointLight(0x38bdf8, 2.2, 9.5, 1.3);
    overheadCyan.position.set(0.1, 2.55, 0.15);
    scene.add(overheadCyan);

    const wallLogoWash = new THREE.PointLight(0x38bdf8, 1.8, 5.5, 1.4);
    wallLogoWash.position.set(0, 2.45, -1.65);
    scene.add(wallLogoWash);

    const rearRoomLight = new THREE.PointLight(0x7dd3fc, 1.6, 8.5, 1.4);
    rearRoomLight.position.set(0, 2.8, 2.8);
    scene.add(rearRoomLight);

    const caseFill = new THREE.PointLight(0x7dd3fc, 1.4, 3.6, 1.5);
    caseFill.position.set(1.05, 1.45, 0.85);
    scene.add(caseFill);

    // Build Procedural Room & 7 Parts
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const built = buildColdBootLabScene(scene, maxAniso, COLD_BOOT_SLOTS);
    sceneRefs.current = built;

    // Position parts initially on bench
    for (const part of COLD_BOOT_PARTS) {
      const grp = built.partGroups[part.id];
      const isPlaced = stateRef.current.placedMap[part.compatibleSlotId] === part.id;
      if (isPlaced) {
        built.chassisGroup.add(grp);
        grp.position.set(...part.installedPosition);
        grp.rotation.set(...part.installedRotation);
      } else {
        grp.position.set(...part.benchPosition);
        grp.rotation.set(...part.benchRotation);
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    setSceneReady(true);

    // Interaction state
    const keysPressed: Record<string, boolean> = {};
    let hoveredPartId: ColdBootPartId | null = null;
    let hoveredSlotId: ColdBootSlotId | null = null;
    let isPointerDown = false;
    let pointerDownPos = { x: 0, y: 0 };
    let pointerMoved = false;
    let candidateBenchPart: ColdBootPartId | null = null;
    let isLooking = false;
    let activeDragPart: ColdBootPartId | null = null;
    let lastHoverCheck = 0;

    // Update chassis chassisPlane normal from rotated chassis orientation
    const chassisNormal = new THREE.Vector3(0, 0, 1).applyEuler(built.chassisGroup.rotation);
    const chassisWorldCenter = built.chassisGroup.position.clone();
    _chassisPlane.setFromNormalAndCoplanarPoint(chassisNormal, chassisWorldCenter);

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const raycastPartsAndActions = (): {
      partId: ColdBootPartId | null;
      action: string | null;
    } => {
      _raycaster.setFromCamera(_pointer, camera);
      const targets: THREE.Object3D[] = [
        ...Object.values(built.partGroups),
        built.caseFolderGroup,
        built.monitorGroup,
        built.chassisGroup,
      ];
      const hits = _raycaster.intersectObjects(targets, true);
      for (const hit of hits) {
        if (hit.object.userData.partId) {
          return { partId: hit.object.userData.partId as ColdBootPartId, action: null };
        }
        if (hit.object.userData.action) {
          return { partId: null, action: String(hit.object.userData.action) };
        }
      }
      return { partId: null, action: null };
    };

    const raycastSlot = (): ColdBootSlotId | null => {
      _raycaster.setFromCamera(_pointer, camera);
      const slotMeshes = Object.values(built.slotHighlights);
      const hits = _raycaster.intersectObjects(slotMeshes, false);
      if (hits.length > 0 && hits[0].object.userData.slotId) {
        return hits[0].object.userData.slotId as ColdBootSlotId;
      }
      return null;
    };

    const positionDraggedPartAtPointer = (partId: ColdBootPartId) => {
      const grp = built.partGroups[partId];
      if (!grp) return;
      if (grp.parent !== scene) {
        scene.add(grp);
      }
      _raycaster.setFromCamera(_pointer, camera);

      // Snap smoothly toward hovered chassis slot if over chassis, else float above bench
      const overSlot = raycastSlot();
      if (overSlot !== hoveredSlotId) {
        hoveredSlotId = overSlot;
        callbacksRef.current.onHoverSlotChange(overSlot);
      }

      if (overSlot) {
        const slotMesh = built.slotHighlights[overSlot];
        slotMesh.getWorldPosition(_worldPos);
        grp.position.copy(_worldPos);
        grp.position.z += 0.08;
        const spec = COLD_BOOT_PARTS.find((p) => p.id === partId);
        if (spec) {
          grp.rotation.set(
            spec.installedRotation[0] * 0.6,
            built.chassisGroup.rotation.y,
            spec.installedRotation[2] * 0.6
          );
        }
      } else {
        // Intersect horizontal lift plane above bench, or vertical plane near chassis on right
        if (_pointer.x > 0.15 && _raycaster.ray.intersectPlane(_chassisPlane, _hitPoint)) {
          grp.position.set(
            THREE.MathUtils.clamp(_hitPoint.x, -1.6, 1.75),
            THREE.MathUtils.clamp(_hitPoint.y, 1.05, 1.78),
            THREE.MathUtils.clamp(_hitPoint.z, -0.4, 0.95)
          );
        } else if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
          grp.position.set(
            THREE.MathUtils.clamp(_hitPoint.x, -1.6, 1.75),
            1.14,
            THREE.MathUtils.clamp(_hitPoint.z, -0.45, 0.85)
          );
        }
        grp.rotation.set(0, 0, 0);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      updateNdc(e.clientX, e.clientY);
      isPointerDown = true;
      pointerMoved = false;
      pointerDownPos = { x: e.clientX, y: e.clientY };

      const currentHeld = stateRef.current.heldPartId;
      if (currentHeld) {
        // Click/tap while holding a part via Inspection button -> try placing in slot or cancel
        const slotId = raycastSlot();
        if (slotId) {
          callbacksRef.current.onAttemptPlace(currentHeld, slotId);
          isPointerDown = false;
          return;
        }
      }

      const hit = raycastPartsAndActions();
      if (hit.partId) {
        const isPlaced = Object.values(stateRef.current.placedMap).includes(hit.partId);
        if (!isPlaced) {
          candidateBenchPart = hit.partId;
        } else {
          candidateBenchPart = null;
        }
        isLooking = false;
      } else {
        candidateBenchPart = null;
        isLooking = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateNdc(e.clientX, e.clientY);

      if (isPointerDown) {
        const dx = e.clientX - pointerDownPos.x;
        const dy = e.clientY - pointerDownPos.y;
        if (Math.hypot(dx, dy) > 6) {
          pointerMoved = true;
        }

        if (pointerMoved && candidateBenchPart && !activeDragPart) {
          activeDragPart = candidateBenchPart;
          callbacksRef.current.onStartHoldPart(activeDragPart);
        }

        if (activeDragPart) {
          positionDraggedPartAtPointer(activeDragPart);
          renderer.domElement.style.cursor = 'grabbing';
          return;
        }

        if (isLooking && pointerMoved) {
          const cam = cameraTargetsRef.current;
          cam.yaw -= dx * 0.0042;
          cam.pitch = THREE.MathUtils.clamp(cam.pitch + dy * 0.0032, -0.92, 0.92);
          pointerDownPos = { x: e.clientX, y: e.clientY };
          renderer.domElement.style.cursor = 'move';
          return;
        }
      }

      // If user clicked "Pick up" from inspection panel, let pointer guide the held part
      const currentHeld = stateRef.current.heldPartId;
      if (currentHeld && !isPointerDown) {
        positionDraggedPartAtPointer(currentHeld);
        renderer.domElement.style.cursor = 'grabbing';
        return;
      }

      // Hover throttle (~20fps)
      const now = performance.now();
      if (now - lastHoverCheck < 45) return;
      lastHoverCheck = now;

      const hit = raycastPartsAndActions();
      hoveredPartId = hit.partId;
      renderer.domElement.style.cursor = hit.partId || hit.action ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      updateNdc(e.clientX, e.clientY);

      if (activeDragPart) {
        const droppedOnSlot = raycastSlot();
        if (droppedOnSlot) {
          callbacksRef.current.onAttemptPlace(activeDragPart, droppedOnSlot);
        } else {
          callbacksRef.current.onCancelHold();
          const partSpec = COLD_BOOT_PARTS.find((p) => p.id === activeDragPart);
          const grp = built.partGroups[activeDragPart];
          if (partSpec && grp) {
            grp.position.set(...partSpec.benchPosition);
            grp.rotation.set(...partSpec.benchRotation);
          }
        }
        activeDragPart = null;
        candidateBenchPart = null;
        hoveredSlotId = null;
        callbacksRef.current.onHoverSlotChange(null);
        isPointerDown = false;
        renderer.domElement.style.cursor = 'grab';
        return;
      }

      if (!pointerMoved) {
        const hit = raycastPartsAndActions();
        if (hit.partId) {
          callbacksRef.current.onInspectPart(hit.partId);
        } else if (hit.action === 'open_case_file') {
          callbacksRef.current.onOpenCaseFile();
        } else if (hit.action === 'power_button') {
          callbacksRef.current.onTriggerPowerOn();
        } else if (hit.action === 'focus_monitor') {
          const cam = cameraTargetsRef.current;
          cam.pos.set(-0.22, 1.56, 0.92);
          const angles = computeYawPitch(cam.pos, new THREE.Vector3(-0.18, 1.48, -0.45));
          cam.yaw = angles.yaw;
          cam.pitch = angles.pitch;
        }
      }

      isPointerDown = false;
      isLooking = false;
      candidateBenchPart = null;
      renderer.domElement.style.cursor = 'grab';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keysPressed[e.code] = true;

      if (e.code === 'KeyE') {
        if (hoveredPartId) {
          callbacksRef.current.onInspectPart(hoveredPartId);
        } else {
          // Inspect next unplaced part
          const placedSet = new Set(Object.values(stateRef.current.placedMap));
          const next = COLD_BOOT_PARTS.find((p) => !placedSet.has(p.id)) || COLD_BOOT_PARTS[0];
          callbacksRef.current.onInspectPart(next.id);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed[e.code] = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(0.08, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;
      const cam = cameraTargetsRef.current;

      // Keyboard / Touch WASD camera movement relative to current horizontal yaw
      const strafe =
        (keysPressed['KeyD'] || keysPressed['ArrowRight'] ? 1 : 0) -
        (keysPressed['KeyA'] || keysPressed['ArrowLeft'] ? 1 : 0) +
        st.touchMoveDir.x;
      const forward =
        (keysPressed['KeyW'] || keysPressed['ArrowUp'] ? 1 : 0) -
        (keysPressed['KeyS'] || keysPressed['ArrowDown'] ? 1 : 0) -
        st.touchMoveDir.z;

      if (strafe !== 0 || forward !== 0) {
        const speed = 2.15 * delta;
        const fwdX = Math.sin(cam.smoothYaw);
        const fwdZ = -Math.cos(cam.smoothYaw);
        const rightX = Math.cos(cam.smoothYaw);
        const rightZ = Math.sin(cam.smoothYaw);

        const nextX = THREE.MathUtils.clamp(
          cam.pos.x + (fwdX * forward + rightX * strafe) * speed,
          -3.25,
          3.25
        );
        const nextZ = THREE.MathUtils.clamp(
          cam.pos.z + (fwdZ * forward + rightZ * strafe) * speed,
          -1.65,
          4.15
        );

        // Keep player outside the physical workbench footprint (-2.1..2.1, -0.95..1.18)
        const hitsBench = nextX > -2.1 && nextX < 2.1 && nextZ > -0.95 && nextZ < 1.18;
        if (!hitsBench) {
          cam.pos.x = nextX;
          cam.pos.z = nextZ;
        } else {
          // Allow sliding along whichever axis stays clear of bench
          const slideX = cam.pos.x > -2.1 && cam.pos.x < 2.1 ? cam.pos.x : nextX;
          const slideZ = cam.pos.z > -0.95 && cam.pos.z < 1.18 ? cam.pos.z : nextZ;
          if (!(slideX > -2.1 && slideX < 2.1 && slideZ > -0.95 && slideZ < 1.18)) {
            cam.pos.x = slideX;
            cam.pos.z = slideZ;
          }
        }
      }

      // Smooth damped camera positioning + full 360° spherical look orientation
      camera.position.x = THREE.MathUtils.damp(camera.position.x, cam.pos.x, 7, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, cam.pos.y, 7, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, cam.pos.z, 7, delta);

      cam.smoothYaw = dampAngle(cam.smoothYaw, cam.yaw, 9, delta);
      cam.smoothPitch = THREE.MathUtils.damp(cam.smoothPitch, cam.pitch, 9, delta);

      _lookTarget.set(
        camera.position.x + Math.sin(cam.smoothYaw) * Math.cos(cam.smoothPitch) * 2.5,
        camera.position.y + Math.sin(cam.smoothPitch) * 2.5,
        camera.position.z - Math.cos(cam.smoothYaw) * Math.cos(cam.smoothPitch) * 2.5
      );
      camera.lookAt(_lookTarget);

      // Part lift on hover/selection (when unplaced & not dragged)
      for (const part of COLD_BOOT_PARTS) {
        const grp = built.partGroups[part.id];
        const isPlaced = st.placedMap[part.compatibleSlotId] === part.id;
        if (!isPlaced && st.heldPartId !== part.id && activeDragPart !== part.id) {
          const isHighlighted = st.selectedPartId === part.id || hoveredPartId === part.id;
          const targetY = part.benchPosition[1] + (isHighlighted ? 0.035 + Math.sin(elapsed * 4) * 0.008 : 0);
          grp.position.y = THREE.MathUtils.damp(grp.position.y, targetY, 10, delta);
          grp.position.x = THREE.MathUtils.damp(grp.position.x, part.benchPosition[0], 10, delta);
          grp.position.z = THREE.MathUtils.damp(grp.position.z, part.benchPosition[2], 10, delta);
          grp.rotation.set(...part.benchRotation);
        }
      }

      // Slot highlights when holding or dragging a part
      const heldId = st.heldPartId || activeDragPart;
      const mbInstalled = st.placedMap['slot-motherboard'] === 'motherboard';
      for (const slot of COLD_BOOT_SLOTS) {
        const mesh = built.slotHighlights[slot.id];
        const outline = built.slotOutlines[slot.id];
        if (!mesh || !outline) continue;
        const fillMat = mesh.material as THREE.MeshBasicMaterial;
        const lineMat = outline.material as THREE.LineBasicMaterial;
        const occupied = Boolean(st.placedMap[slot.id]);

        if (occupied) {
          fillMat.opacity = 0;
          lineMat.opacity = 0.08;
          lineMat.color.setHex(0x34d399);
        } else if (heldId) {
          const partSpec = COLD_BOOT_PARTS.find((p) => p.id === heldId);
          const isCompatible = partSpec?.compatibleSlotId === slot.id;
          const needsMb = Boolean(partSpec?.requiresMotherboard && !mbInstalled);
          const isHovered = hoveredSlotId === slot.id;

          if (isCompatible && !needsMb) {
            fillMat.color.setHex(0x34d399);
            fillMat.opacity = isHovered ? 0.42 : 0.22;
            lineMat.color.setHex(0x34d399);
            lineMat.opacity = 0.95;
          } else if (isHovered) {
            fillMat.color.setHex(0xf59e0b);
            fillMat.opacity = 0.32;
            lineMat.color.setHex(0xf59e0b);
            lineMat.opacity = 0.9;
          } else {
            fillMat.color.setHex(0x38bdf8);
            fillMat.opacity = 0.07;
            lineMat.color.setHex(0x38bdf8);
            lineMat.opacity = 0.35;
          }
        } else {
          fillMat.color.setHex(0x38bdf8);
          fillMat.opacity = 0.06;
          lineMat.color.setHex(0x38bdf8);
          lineMat.opacity = 0.3;
        }
      }

      // Spin cooling & GPU fans when booted
      if (st.phase === 'booting' || st.phase === 'evidence_ready' || st.phase === 'completed') {
        for (const blade of built.fanBlades) {
          blade.rotation.y += delta * 14;
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', handleResize);

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-[#070d18] overflow-hidden select-none">
      <div ref={mountRef} className="w-full h-full" />

      {!sceneReady && !contextLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#070d18] text-slate-200 gap-4 p-6">
          <img
            src={conceptFallbackImg}
            alt="Tracebase Cold Boot forensic laboratory loading preview"
            referrerPolicy="no-referrer"
            className="w-full max-w-md rounded-xl border border-slate-700 object-cover opacity-80"
          />
          <div className="text-sm font-mono text-cyan-300">
            Initializing 3D Forensic Workbench...
          </div>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#070d18]/95 text-slate-200 p-6 text-center gap-3">
          <p className="text-base font-semibold text-white">3D WebGL context was interrupted</p>
          <p className="text-xs text-slate-400 max-w-md">
            Your browser suspended GPU rendering. Use the 2D accessible assembly checklist or reset
            the viewport to continue.
          </p>
        </div>
      )}
    </div>
  );
}
