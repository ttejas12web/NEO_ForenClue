import { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, Cylinder, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

export type MicroscopePartId =
  | 'ocular-head'
  | 'revolving-nosepiece'
  | 'objective-lenses'
  | 'mechanical-stage'
  | 'abbe-condenser'
  | 'kohler-illuminator'
  | 'coaxial-focus'
  | 'immersion-oil-slide';

function createForenclueEmbroideryTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0a1128';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#1e2942';
  ctx.lineWidth = 1;
  for (let i = 0; i < canvas.width; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, canvas.height);
    ctx.stroke();
  }
  for (let j = 0; j < canvas.height; j += 6) {
    ctx.beginPath();
    ctx.moveTo(0, j);
    ctx.lineTo(canvas.width, j);
    ctx.stroke();
  }

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 12;
  ctx.setLineDash([22, 14]);
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 4;
  ctx.setLineDash([]);
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 46, canvas.width - 92, canvas.height - 92);

  ctx.font = '40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f59e0b';
  ctx.fillText('🔬   ✦   🧬   ✦   ⚖️', canvas.width / 2, 110);

  ctx.shadowColor = '#d97706';
  ctx.shadowBlur = 14;
  ctx.font = '900 86px "Montserrat", "Arial Black", sans-serif';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('FORENCLUE', canvas.width / 2, 225);

  ctx.shadowBlur = 0;
  ctx.font = '700 32px "Montserrat", sans-serif';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('FORENSIC EDTECH SIMULATION', canvas.width / 2, 320);

  ctx.font = '600 24px monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('AUTHENTICATED LABORATORY INSTRUMENT • FC-9000', canvas.width / 2, 395);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export interface Microscope3DProps {
  focus: number;
  fineFocus?: number;
  objective: number;
  lightIntensity: number;
  powerOn?: boolean;
  condenserHeight?: number;
  condenserIris?: number;
  immersionOil?: boolean;
  stageX: number;
  stageY: number;
  highlightedPartId?: MicroscopePartId | null;
  onSelectPart?: (partId: MicroscopePartId) => void;
}

export function Microscope3D({
  focus,
  fineFocus = 50,
  objective,
  lightIntensity,
  powerOn = true,
  condenserHeight = 85,
  condenserIris = 75,
  immersionOil = false,
  stageX,
  stageY,
  highlightedPartId = null,
  onSelectPart,
}: Microscope3DProps) {
  const nosepieceRef = useRef<THREE.Group>(null);
  const stageRef = useRef<THREE.Group>(null);
  const slideGroupRef = useRef<THREE.Group>(null);
  const condenserGroupRef = useRef<THREE.Group>(null);
  const irisLeverRef = useRef<THREE.Group>(null);
  const leftCoarseKnobRef = useRef<THREE.Group>(null);
  const leftFineKnobRef = useRef<THREE.Group>(null);
  const rightCoarseKnobRef = useRef<THREE.Group>(null);
  const rightFineKnobRef = useRef<THREE.Group>(null);
  const highlightRingRef = useRef<THREE.Mesh>(null);

  const [hoveredPart, setHoveredPart] = useState<MicroscopePartId | null>(null);

  useEffect(() => {
    if (hoveredPart) {
      document.body.style.cursor = 'pointer';
    }
    return () => {
      if (hoveredPart) document.body.style.cursor = 'auto';
    };
  }, [hoveredPart]);

  const embroideryTexture = useMemo(() => createForenclueEmbroideryTexture(), []);

  const objRotations: Record<number, number> = {
    4: 0,
    10: Math.PI / 2,
    40: Math.PI,
    100: -Math.PI / 2,
  };

  // Target positions in local microscope coordinates for the 3D selection ring
  const partLocalPositions: Record<MicroscopePartId, [number, number, number]> = {
    'ocular-head': [0, 8.1, 0.85],
    'revolving-nosepiece': [0, 6.2, 1.2],
    'objective-lenses': [0, 5.45, 1.2],
    'mechanical-stage': [0, 3.15, 1.2],
    'abbe-condenser': [0, 2.55, 1.2],
    'kohler-illuminator': [0, 0.85, 1.2],
    'coaxial-focus': [0, 3.0, -1.0],
    'immersion-oil-slide': [0, 3.25, 1.2],
  };

  const effectiveLight = powerOn ? lightIntensity : 0;

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    // 1. Nosepiece rotation (plus gentle demo indexing sweep when revolving-nosepiece or objective-lenses is highlighted)
    if (nosepieceRef.current) {
      const demoOffset =
        highlightedPartId === 'revolving-nosepiece' || highlightedPartId === 'objective-lenses'
          ? Math.sin(t * 2.2) * 0.35
          : 0;
      const targetRotation = new THREE.Euler(0, (objRotations[objective] || 0) + demoOffset, 0);
      const targetQuat = new THREE.Quaternion().setFromEuler(targetRotation);
      nosepieceRef.current.quaternion.slerp(targetQuat, 0.12);
    }

    // 2. Stage vertical focus elevation (plus gentle demo oscillation when coaxial-focus is highlighted)
    if (stageRef.current) {
      const focusDemo = highlightedPartId === 'coaxial-focus' ? Math.sin(t * 3.0) * 12 : 0;
      const combinedFocus = THREE.MathUtils.clamp(
        focus + focusDemo + (fineFocus - 50) * 0.08,
        0,
        100
      );
      const targetY = 1.5 + (combinedFocus / 100) * 1.5;
      stageRef.current.position.y = THREE.MathUtils.lerp(stageRef.current.position.y, targetY, 0.2);
    }

    // 3. Mechanical stage X-Y slide translation (plus demo sweep when mechanical-stage is highlighted)
    if (slideGroupRef.current) {
      const demoX = highlightedPartId === 'mechanical-stage' ? Math.sin(t * 2.6) * 0.22 : 0;
      const demoZ = highlightedPartId === 'mechanical-stage' ? Math.cos(t * 2.6) * 0.16 : 0;
      slideGroupRef.current.position.x = THREE.MathUtils.lerp(
        slideGroupRef.current.position.x,
        (stageX - 50) / 40 + demoX,
        0.2
      );
      slideGroupRef.current.position.z = THREE.MathUtils.lerp(
        slideGroupRef.current.position.z,
        (stageY - 50) / 40 + demoZ,
        0.2
      );
    }

    // 4. Substage Abbe condenser height & iris lever (plus demo sweep when abbe-condenser is highlighted)
    if (condenserGroupRef.current) {
      const demoCond = highlightedPartId === 'abbe-condenser' ? Math.sin(t * 2.8) * 0.12 : 0;
      const targetCondenserY = -0.55 + (condenserHeight / 100) * 0.35 + demoCond;
      condenserGroupRef.current.position.y = THREE.MathUtils.lerp(
        condenserGroupRef.current.position.y,
        targetCondenserY,
        0.18
      );
    }

    if (irisLeverRef.current) {
      const demoIris = highlightedPartId === 'abbe-condenser' ? Math.sin(t * 3.5) * 0.35 : 0;
      const targetAngle = ((condenserIris - 50) / 50) * 0.55 + demoIris;
      irisLeverRef.current.rotation.y = THREE.MathUtils.lerp(
        irisLeverRef.current.rotation.y,
        targetAngle,
        0.2
      );
    }

    // 5. Coaxial Coarse & Fine Focus Knobs rotation
    const knobDemo = highlightedPartId === 'coaxial-focus' ? t * 2.4 : 0;
    const coarseRot = focus * 0.12 + knobDemo;
    const fineRot = fineFocus * 0.45 + knobDemo * 2.2;
    if (leftCoarseKnobRef.current) leftCoarseKnobRef.current.rotation.x = coarseRot;
    if (rightCoarseKnobRef.current) rightCoarseKnobRef.current.rotation.x = coarseRot;
    if (leftFineKnobRef.current) leftFineKnobRef.current.rotation.x = fineRot;
    if (rightFineKnobRef.current) rightFineKnobRef.current.rotation.x = fineRot;

    // 6. Animated 3D Target Ring around currently highlighted/inspected part
    if (highlightRingRef.current && highlightedPartId) {
      const targetPos = partLocalPositions[highlightedPartId];
      highlightRingRef.current.position.set(targetPos[0], targetPos[1], targetPos[2]);
      highlightRingRef.current.rotation.z = t * 1.4;
      const s = 1.0 + Math.sin(t * 4.0) * 0.06;
      highlightRingRef.current.scale.set(s, s, 1);
    }
  });

  const isPartActive = (id: MicroscopePartId) =>
    highlightedPartId === id || hoveredPart === id;

  const partEmissive = (id: MicroscopePartId, baseColor = '#38bdf8') => ({
    emissive: isPartActive(id) ? baseColor : '#000000',
    emissiveIntensity: highlightedPartId === id ? 0.55 : hoveredPart === id ? 0.35 : 0,
  });

  const bindPartEvents = (id: MicroscopePartId) => ({
    onClick: (e: any) => {
      e.stopPropagation();
      onSelectPart?.(id);
    },
    onPointerOver: (e: any) => {
      e.stopPropagation();
      setHoveredPart(id);
    },
    onPointerOut: (e: any) => {
      e.stopPropagation();
      setHoveredPart((prev) => (prev === id ? null : prev));
    },
  });

  const bodyProps = {
    color: '#f0f2f5',
    roughness: 0.1,
    metalness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  };

  const darkMetalProps = {
    color: '#1a1a1a',
    roughness: 0.5,
    metalness: 0.8,
    clearcoat: 0.3,
  };

  const silverMetalProps = {
    color: '#d0d0d0',
    roughness: 0.3,
    metalness: 0.9,
    clearcoat: 0.5,
  };

  const glassProps = {
    color: '#ffffff',
    transmission: 0.95,
    opacity: 1,
    metalness: 0.1,
    roughness: 0,
    ior: 1.52,
    thickness: 0.5,
    specularIntensity: 1,
  };

  return (
    <group position={[0, -3.5, 0]}>
      {/* 3D Highlight Target Ring for Guided Tour */}
      {highlightedPartId && (
        <mesh ref={highlightRingRef} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.15, 0.045, 16, 48]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      )}

      {/* Base Foot */}
      <RoundedBox args={[3.5, 0.6, 5]} position={[0, 0.3, 0.5]} radius={0.1} smoothness={4}>
        <meshPhysicalMaterial {...bodyProps} />
      </RoundedBox>
      <RoundedBox args={[1.5, 0.8, 2]} position={[0, 1.0, -1]} radius={0.1} smoothness={4}>
        <meshPhysicalMaterial {...bodyProps} />
      </RoundedBox>

      {/* Main Rocker Power Switch on Base */}
      <Box
        args={[0.22, 0.12, 0.32]}
        position={[1.5, 0.62, 1.5]}
        rotation={[0, 0, powerOn ? 0.22 : -0.22]}
        {...bindPartEvents('kohler-illuminator')}
      >
        <meshPhysicalMaterial
          color={powerOn && effectiveLight > 0 ? '#10b981' : '#334155'}
          emissive={powerOn && effectiveLight > 0 ? '#10b981' : '#000000'}
          emissiveIntensity={powerOn ? 0.6 : 0}
          metalness={0.4}
          roughness={0.4}
        />
      </Box>

      {/* PART 6: Köhler Field Collector & Illuminator Housing */}
      <group position={[0, 0.7, 1.2]} {...bindPartEvents('kohler-illuminator')}>
        <Cylinder args={[0.7, 0.8, 0.3, 64]}>
          <meshPhysicalMaterial
            {...darkMetalProps}
            {...partEmissive('kohler-illuminator', '#f59e0b')}
          />
        </Cylinder>
        <Cylinder args={[0.74, 0.74, 0.08, 48]} position={[0, 0.12, 0]}>
          <meshPhysicalMaterial
            {...silverMetalProps}
            {...partEmissive('kohler-illuminator', '#f59e0b')}
          />
        </Cylinder>
        <Cylinder args={[0.55, 0.55, 0.32, 64]}>
          <meshPhysicalMaterial
            emissive="#fef08a"
            emissiveIntensity={
              effectiveLight / 35 + (highlightedPartId === 'kohler-illuminator' ? 1.2 : 0)
            }
            color="#fff"
          />
        </Cylinder>
        {effectiveLight > 2 && (
          <Cylinder
            args={[0.18 + (condenserIris / 100) * 0.22, 0.48, 1.85, 32, 1, true]}
            position={[0, 1.05, 0]}
          >
            <meshBasicMaterial
              color="#fef9c3"
              transparent
              opacity={Math.min(0.32, (effectiveLight / 100) * 0.26)}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </Cylinder>
        )}
        <pointLight
          position={[0, 0.5, 0]}
          intensity={(effectiveLight / 100) * 30}
          distance={10}
          color="#fffbeb"
        />
      </group>

      {/* Microscope C-Arm Frame */}
      <RoundedBox
        args={[1.4, 6, 1.4]}
        position={[0, 4, -1.2]}
        rotation={[0.1, 0, 0]}
        radius={0.2}
        smoothness={4}
      >
        <meshPhysicalMaterial {...bodyProps} />
      </RoundedBox>
      <RoundedBox
        args={[1.4, 1.5, 2.5]}
        position={[0, 6.8, -0.2]}
        rotation={[0.0, 0, 0]}
        radius={0.2}
        smoothness={4}
      >
        <meshPhysicalMaterial {...bodyProps} />
      </RoundedBox>

      {/* ForenClue Gold Embroidery Badges */}
      <group position={[-0.71, 4.3, -1.2]} rotation={[0.1, -Math.PI / 2, 0]}>
        <RoundedBox args={[1.8, 1.0, 0.04]} radius={0.03}>
          <meshStandardMaterial color="#b45309" metalness={0.9} roughness={0.2} />
        </RoundedBox>
        {embroideryTexture && (
          <Box args={[1.7, 0.9, 0.05]} position={[0, 0, 0.01]}>
            <meshStandardMaterial map={embroideryTexture} roughness={0.6} metalness={0.1} />
          </Box>
        )}
      </group>

      <group position={[0.71, 4.3, -1.2]} rotation={[0.1, Math.PI / 2, 0]}>
        <RoundedBox args={[1.8, 1.0, 0.04]} radius={0.03}>
          <meshStandardMaterial color="#b45309" metalness={0.9} roughness={0.2} />
        </RoundedBox>
        {embroideryTexture && (
          <Box args={[1.7, 0.9, 0.05]} position={[0, 0, 0.01]}>
            <meshStandardMaterial map={embroideryTexture} roughness={0.6} metalness={0.1} />
          </Box>
        )}
      </group>

      <group position={[0, 0.61, 2.0]} rotation={[-0.1, 0, 0]}>
        <RoundedBox args={[2.4, 0.05, 1.0]} radius={0.02}>
          <meshStandardMaterial color="#b45309" metalness={0.95} roughness={0.15} />
        </RoundedBox>
        {embroideryTexture && (
          <Box args={[2.3, 0.06, 0.9]} position={[0, 0.01, 0]}>
            <meshStandardMaterial map={embroideryTexture} roughness={0.5} metalness={0.2} />
          </Box>
        )}
      </group>

      {/* PART 1: Siedentopf Binocular Head & 10x Widefield Oculars */}
      <group
        position={[0, 7.5, 0.5]}
        rotation={[0.2, 0, 0]}
        {...bindPartEvents('ocular-head')}
      >
        <Cylinder args={[0.8, 0.8, 1, 64]}>
          <meshPhysicalMaterial {...bodyProps} {...partEmissive('ocular-head')} />
        </Cylinder>

        {/* Left 10x Widefield Eyepiece */}
        <group position={[-0.4, 0.5, 0.5]} rotation={[0.4, 0, 0]}>
          <Cylinder args={[0.15, 0.2, 1.5, 64]}>
            <meshPhysicalMaterial {...darkMetalProps} {...partEmissive('ocular-head')} />
          </Cylinder>
          <Cylinder args={[0.22, 0.22, 0.3, 64]} position={[0, 0.8, 0]}>
            <meshPhysicalMaterial color="#111" roughness={0.8} {...partEmissive('ocular-head')} />
          </Cylinder>
          <Cylinder args={[0.15, 0.15, 0.31, 32]} position={[0, 0.8, 0]}>
            <meshPhysicalMaterial {...glassProps} />
          </Cylinder>
        </group>

        {/* Right 10x Widefield Eyepiece with Ocular Micrometer Graticule */}
        <group position={[0.4, 0.5, 0.5]} rotation={[0.4, 0, 0]}>
          <Cylinder args={[0.15, 0.2, 1.5, 64]}>
            <meshPhysicalMaterial {...darkMetalProps} {...partEmissive('ocular-head')} />
          </Cylinder>
          <Cylinder args={[0.22, 0.22, 0.3, 64]} position={[0, 0.8, 0]}>
            <meshPhysicalMaterial color="#111" roughness={0.8} {...partEmissive('ocular-head')} />
          </Cylinder>
          <Cylinder args={[0.15, 0.15, 0.31, 32]} position={[0, 0.8, 0]}>
            <meshPhysicalMaterial {...glassProps} />
          </Cylinder>
        </group>
      </group>

      {/* PART 2 & PART 3: Parfocal Quadruple Revolving Nosepiece & DIN Objectives */}
      <group position={[0, 6.2, 1.2]}>
        <Cylinder
          args={[0.9, 1.1, 0.6, 64]}
          position={[0, 0.3, 0]}
          {...bindPartEvents('revolving-nosepiece')}
        >
          <meshPhysicalMaterial {...bodyProps} {...partEmissive('revolving-nosepiece')} />
        </Cylinder>

        <group ref={nosepieceRef}>
          {/* Nosepiece Turret Ring */}
          <group {...bindPartEvents('revolving-nosepiece')}>
            <Cylinder args={[0.9, 0.9, 0.2, 64]}>
              <meshPhysicalMaterial {...darkMetalProps} {...partEmissive('revolving-nosepiece')} />
            </Cylinder>
            <Cylinder args={[0.92, 0.92, 0.05, 64]} position={[0, 0.05, 0]}>
              <meshPhysicalMaterial
                {...silverMetalProps}
                {...partEmissive('revolving-nosepiece')}
              />
            </Cylinder>
          </group>

          {/* 4x Scanning Plan Achromat (Red ISO Ring, NA 0.10) */}
          <group position={[0, 0, 0.65]} {...bindPartEvents('objective-lenses')}>
            <Cylinder args={[0.2, 0.15, 0.7, 32]} position={[0, -0.4, 0]}>
              <meshPhysicalMaterial {...silverMetalProps} {...partEmissive('objective-lenses')} />
            </Cylinder>
            <Cylinder args={[0.16, 0.16, 0.1, 32]} position={[0, -0.4, 0]}>
              <meshPhysicalMaterial color="#ef4444" roughness={0.2} metalness={0.5} />
            </Cylinder>
            <Cylinder args={[0.12, 0.12, 0.1, 32]} position={[0, -0.75, 0]}>
              <meshPhysicalMaterial {...glassProps} />
            </Cylinder>
          </group>

          {/* 10x Low-Power Plan Achromat (Yellow ISO Ring, NA 0.25) */}
          <group position={[0.65, 0, 0]} {...bindPartEvents('objective-lenses')}>
            <Cylinder args={[0.2, 0.15, 0.9, 32]} position={[0, -0.5, 0]}>
              <meshPhysicalMaterial {...silverMetalProps} {...partEmissive('objective-lenses')} />
            </Cylinder>
            <Cylinder args={[0.16, 0.16, 0.1, 32]} position={[0, -0.5, 0]}>
              <meshPhysicalMaterial color="#eab308" roughness={0.2} metalness={0.5} />
            </Cylinder>
            <Cylinder args={[0.12, 0.12, 0.1, 32]} position={[0, -0.95, 0]}>
              <meshPhysicalMaterial {...glassProps} />
            </Cylinder>
          </group>

          {/* 40x High-Dry Plan Fluorite (Blue ISO Ring, NA 0.65) */}
          <group position={[0, 0, -0.65]} {...bindPartEvents('objective-lenses')}>
            <Cylinder args={[0.2, 0.15, 1.1, 32]} position={[0, -0.6, 0]}>
              <meshPhysicalMaterial {...silverMetalProps} {...partEmissive('objective-lenses')} />
            </Cylinder>
            <Cylinder args={[0.16, 0.16, 0.1, 32]} position={[0, -0.6, 0]}>
              <meshPhysicalMaterial color="#3b82f6" roughness={0.2} metalness={0.5} />
            </Cylinder>
            <Cylinder args={[0.12, 0.12, 0.1, 32]} position={[0, -1.15, 0]}>
              <meshPhysicalMaterial {...glassProps} />
            </Cylinder>
          </group>

          {/* 100x Oil-Immersion Plan Apochromat (White + Black ISO Rings, NA 1.25) */}
          <group position={[-0.65, 0, 0]} {...bindPartEvents('objective-lenses')}>
            <Cylinder args={[0.2, 0.15, 1.3, 32]} position={[0, -0.7, 0]}>
              <meshPhysicalMaterial {...silverMetalProps} {...partEmissive('objective-lenses')} />
            </Cylinder>
            <Cylinder args={[0.16, 0.16, 0.09, 32]} position={[0, -0.68, 0]}>
              <meshPhysicalMaterial color="#ffffff" roughness={0.2} metalness={0.5} />
            </Cylinder>
            <Cylinder args={[0.162, 0.162, 0.05, 32]} position={[0, -0.82, 0]}>
              <meshPhysicalMaterial color="#09090b" roughness={0.2} metalness={0.5} />
            </Cylinder>
            <Cylinder args={[0.12, 0.12, 0.1, 32]} position={[0, -1.35, 0]}>
              <meshPhysicalMaterial {...glassProps} />
            </Cylinder>
          </group>
        </group>
      </group>

      {/* PART 4, PART 5 & PART 8: Coaxial Mechanical Stage, Substage Abbe Condenser & Mounted Slide */}
      <group ref={stageRef} position={[0, 3.0, 1.2]}>
        {/* PART 4: Mechanical Stage Plate & Coaxial X-Y Vernier Assembly */}
        <group {...bindPartEvents('mechanical-stage')}>
          <RoundedBox args={[3.2, 0.15, 3.2]} radius={0.05} smoothness={4}>
            <meshPhysicalMaterial {...darkMetalProps} {...partEmissive('mechanical-stage')} />
          </RoundedBox>

          <RoundedBox args={[3.4, 0.2, 0.5]} position={[0, 0.15, -1.35]} radius={0.05}>
            <meshPhysicalMaterial
              color="#2a2a2a"
              roughness={0.6}
              metalness={0.5}
              {...partEmissive('mechanical-stage')}
            />
          </RoundedBox>
          <RoundedBox args={[0.5, 0.2, 3.2]} position={[1.45, 0.15, 0]} radius={0.05}>
            <meshPhysicalMaterial
              color="#2a2a2a"
              roughness={0.6}
              metalness={0.5}
              {...partEmissive('mechanical-stage')}
            />
          </RoundedBox>

          {/* Coaxial X-Y Translation Knobs */}
          <group position={[1.7, -0.5, -1.3]}>
            <Cylinder args={[0.08, 0.08, 1, 32]} rotation={[Math.PI / 2, 0, 0]}>
              <meshPhysicalMaterial {...silverMetalProps} {...partEmissive('mechanical-stage')} />
            </Cylinder>
            <Cylinder
              args={[0.2, 0.2, 0.3, 64]}
              position={[0, 0, 0.5]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <meshPhysicalMaterial {...darkMetalProps} {...partEmissive('mechanical-stage')} />
            </Cylinder>
            <Cylinder
              args={[0.15, 0.15, 0.3, 64]}
              position={[0, 0, 0.8]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <meshPhysicalMaterial
                color="#111"
                roughness={0.6}
                metalness={0.4}
                {...partEmissive('mechanical-stage')}
              />
            </Cylinder>
          </group>
        </group>

        {/* PART 5: Substage Abbe Condenser (NA 1.25) & Aperture Iris Diaphragm Lever */}
        <group
          ref={condenserGroupRef}
          position={[0, -0.25, 0]}
          {...bindPartEvents('abbe-condenser')}
        >
          <Cylinder args={[0.5, 0.7, 0.4, 64]}>
            <meshPhysicalMaterial {...darkMetalProps} {...partEmissive('abbe-condenser')} />
          </Cylinder>
          <Cylinder args={[0.4, 0.4, 0.41, 64]}>
            <meshPhysicalMaterial
              color="#000"
              metalness={0.8}
              roughness={0.2}
              {...partEmissive('abbe-condenser')}
            />
          </Cylinder>
          <Cylinder args={[0.3, 0.3, 0.1, 32]} position={[0, 0.2, 0]}>
            <meshPhysicalMaterial {...glassProps} />
          </Cylinder>

          {/* Aperture Iris Diaphragm Lever */}
          <group ref={irisLeverRef}>
            <Cylinder
              args={[0.045, 0.045, 0.65, 16]}
              position={[-0.6, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <meshPhysicalMaterial {...silverMetalProps} {...partEmissive('abbe-condenser')} />
            </Cylinder>
          </group>
        </group>

        {/* PART 8: Borosilicate Glass Slide (1.0 mm), Coverslip (0.17 mm) & Immersion Oil Meniscus */}
        <group
          ref={slideGroupRef}
          position={[(stageX - 50) / 40, 0.1, (stageY - 50) / 40]}
          {...bindPartEvents('immersion-oil-slide')}
        >
          <Box args={[1.5, 0.05, 0.5]}>
            <meshPhysicalMaterial
              {...glassProps}
              opacity={0.65}
              transmission={0.9}
              {...partEmissive('immersion-oil-slide', '#fbbf24')}
            />
          </Box>
          <Box args={[0.4, 0.06, 0.4]}>
            <meshPhysicalMaterial
              {...glassProps}
              color="aliceblue"
              opacity={0.85}
              transmission={0.95}
            />
          </Box>
          <Cylinder args={[0.11, 0.11, 0.07, 32]}>
            <meshPhysicalMaterial
              color="#f59e0b"
              opacity={0.9}
              transparent
              transmission={0.5}
              {...partEmissive('immersion-oil-slide', '#f59e0b')}
            />
          </Cylinder>
          {(immersionOil || highlightedPartId === 'immersion-oil-slide') && (
            <Cylinder args={[0.09, 0.13, 0.09, 32]} position={[0, 0.065, 0]}>
              <meshPhysicalMaterial
                color="#fef08a"
                transmission={0.92}
                opacity={0.95}
                transparent
                ior={1.515}
                roughness={0.02}
                emissive="#fbbf24"
                emissiveIntensity={highlightedPartId === 'immersion-oil-slide' ? 0.6 : 0.15}
              />
            </Cylinder>
          )}
        </group>

        {/* Spring-Loaded Slide Clip */}
        <RoundedBox
          args={[0.15, 0.05, 1.4]}
          position={[(stageX - 50) / 40 - 0.7, 0.12, (stageY - 50) / 40]}
          radius={0.02}
          {...bindPartEvents('mechanical-stage')}
        >
          <meshPhysicalMaterial {...silverMetalProps} {...partEmissive('mechanical-stage')} />
        </RoundedBox>
        <Cylinder
          args={[0.1, 0.1, 0.1, 32]}
          position={[(stageX - 50) / 40 - 0.7, 0.15, (stageY - 50) / 40 + 0.6]}
          {...bindPartEvents('mechanical-stage')}
        >
          <meshPhysicalMaterial {...darkMetalProps} {...partEmissive('mechanical-stage')} />
        </Cylinder>
      </group>

      {/* PART 7: Coaxial Coarse & Fine Rack-and-Pinion Focus Knobs Assembly */}
      <group position={[0, 3.0, -1.0]} {...bindPartEvents('coaxial-focus')}>
        <Cylinder args={[0.15, 0.15, 2.5, 64]} rotation={[0, 0, Math.PI / 2]}>
          <meshPhysicalMaterial {...silverMetalProps} {...partEmissive('coaxial-focus')} />
        </Cylinder>

        {/* Left Coaxial Knobs */}
        <group position={[-1.2, 0, 0]}>
          <group ref={leftCoarseKnobRef}>
            <Cylinder args={[0.5, 0.5, 0.4, 64]} rotation={[0, 0, Math.PI / 2]}>
              <meshPhysicalMaterial {...darkMetalProps} {...partEmissive('coaxial-focus')} />
            </Cylinder>
          </group>
          <group ref={leftFineKnobRef}>
            <Cylinder args={[0.25, 0.25, 0.7, 64]} rotation={[0, 0, Math.PI / 2]}>
              <meshPhysicalMaterial
                color="#111"
                roughness={0.6}
                metalness={0.4}
                {...partEmissive('coaxial-focus', '#fbbf24')}
              />
            </Cylinder>
          </group>
        </group>

        {/* Right Coaxial Knobs */}
        <group position={[1.2, 0, 0]}>
          <group ref={rightCoarseKnobRef}>
            <Cylinder args={[0.5, 0.5, 0.4, 64]} rotation={[0, 0, Math.PI / 2]}>
              <meshPhysicalMaterial {...darkMetalProps} {...partEmissive('coaxial-focus')} />
            </Cylinder>
          </group>
          <group ref={rightFineKnobRef}>
            <Cylinder args={[0.25, 0.25, 0.7, 64]} rotation={[0, 0, Math.PI / 2]}>
              <meshPhysicalMaterial
                color="#111"
                roughness={0.6}
                metalness={0.4}
                {...partEmissive('coaxial-focus', '#fbbf24')}
              />
            </Cylinder>
          </group>
        </group>
      </group>
    </group>
  );
}
