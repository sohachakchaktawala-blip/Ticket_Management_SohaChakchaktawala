import React, { Component, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Float } from '@react-three/drei';
import * as THREE from 'three';

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

class TicketErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function createTicketTexture(isBack = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 560;
  const ctx = canvas.getContext('2d');

  // Cardstock base
  ctx.fillStyle = isBack ? '#f4efe4' : '#12141d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle paper/grain noise
  for (let i = 0; i < 4500; i += 1) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    ctx.fillStyle = isBack ? 'rgba(20, 20, 28, 0.025)' : 'rgba(255, 255, 255, 0.02)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Fine gold foil frame
  ctx.strokeStyle = '#c8a656';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.strokeStyle = isBack ? 'rgba(200, 166, 86, 0.45)' : 'rgba(200, 166, 86, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  // Perforation dashed divider at x = 740
  ctx.save();
  ctx.setLineDash([10, 10]);
  ctx.strokeStyle = isBack ? '#b8b0a0' : 'rgba(200, 166, 86, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(740, 36);
  ctx.lineTo(740, canvas.height - 36);
  ctx.stroke();
  ctx.restore();

  if (!isBack) {
    // Front Royal Ticket Layout
    ctx.fillStyle = '#c8a656';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('VELVET & REEL  •  ROYAL CINEMA SOCIETY', 70, 96);

    ctx.fillStyle = '#f8f6f0';
    ctx.font = '700 56px Georgia, serif';
    ctx.fillText('Midnight 35mm:', 70, 195);
    ctx.fillText('Velvet Dreams', 70, 260);

    ctx.fillStyle = '#a3aab8';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Grand Imperial Theatre  •  Screen 1 (35mm)', 70, 326);

    // Metadata grid
    ctx.fillStyle = '#c8a656';
    ctx.font = '600 15px monospace';
    ctx.fillText('DATE', 70, 405);
    ctx.fillText('TIME', 260, 405);
    ctx.fillText('SEAT', 430, 405);

    ctx.fillStyle = '#f8f6f0';
    ctx.font = '600 24px monospace';
    ctx.fillText('28 DEC 2026', 70, 442);
    ctx.fillText('21:00', 260, 442);
    ctx.fillText('BOX B-12', 430, 442);

    ctx.fillStyle = 'rgba(200, 166, 86, 0.85)';
    ctx.font = '500 16px monospace';
    ctx.fillText('NO. 000950  •  ADMIT ONE', 70, 498);

    // Right stub
    ctx.fillStyle = '#c8a656';
    ctx.font = '600 16px monospace';
    ctx.fillText('STUB', 785, 96);

    ctx.fillStyle = '#f8f6f0';
    ctx.font = '700 32px Georgia, serif';
    ctx.fillText('₹450.00', 785, 160);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '500 17px monospace';
    ctx.fillText('ROW B', 785, 225);
    ctx.fillText('SEAT 12', 785, 255);

    // Barcode on stub
    ctx.fillStyle = '#e5e0d5';
    let bx = 785;
    const widths = [6, 3, 8, 2, 5, 4, 9, 3, 4, 7, 2, 6, 4, 8, 3, 5, 7, 3, 6];
    widths.forEach((w, idx) => {
      if (idx % 2 === 0) {
        ctx.fillRect(bx, 310, w * 1.45, 145);
      }
      bx += w * 1.8;
    });
    ctx.font = '500 14px monospace';
    ctx.fillStyle = '#c8a656';
    ctx.fillText('VR-35MM-0950', 785, 492);
  } else {
    // Back Ivory Stub Layout
    ctx.fillStyle = '#5c1934';
    ctx.font = '600 18px monospace';
    ctx.fillText('MEMORY TICKET  •  COLLECTOR EDITION', 70, 96);

    ctx.fillStyle = '#181a24';
    ctx.font = 'italic 36px Georgia, serif';
    ctx.fillText('“Doors open 30 minutes prior', 70, 210);
    ctx.fillText('to the 35mm feature presentation.”', 70, 260);

    ctx.fillStyle = '#525866';
    ctx.font = '500 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Present this pass at the Royal Circle entrance.', 70, 340);

    // Horizontal Barcode
    ctx.fillStyle = '#181a24';
    let bx = 70;
    const widths = [8, 4, 12, 4, 6, 8, 4, 14, 6, 4, 10, 4, 8, 6, 12, 4, 8, 4, 10, 6, 12, 4, 8, 6, 10, 4];
    widths.forEach((w, idx) => {
      if (idx % 2 === 0) {
        ctx.fillRect(bx, 395, w * 2.1, 88);
      }
      bx += w * 2.4;
    });

    ctx.fillStyle = '#5c1934';
    ctx.font = '600 18px monospace';
    ctx.fillText('N°000950', 785, 482);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function TicketMesh({ pointer, flipped, onToggle }) {
  const groupRef = useRef();
  const [hovered, setHovered] = useState(false);

  const frontTex = useMemo(() => createTicketTexture(false), []);
  const backTex = useMemo(() => createTicketTexture(true), []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    const flipRot = flipped ? Math.PI : 0;
    const targetY = flipRot + pointer.current.x * 0.42 + Math.sin(t * 0.55) * 0.05;
    const targetX = -pointer.current.y * 0.24 + Math.cos(t * 0.45) * 0.03;

    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      targetY,
      Math.min(1, delta * 5.5)
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      targetX,
      Math.min(1, delta * 5.5)
    );
    const scale = hovered ? 1.03 : 1;
    groupRef.current.scale.lerp(new THREE.Vector3(scale, scale, scale), 0.12);
  });

  return (
    <Float speed={1.5} rotationIntensity={0.08} floatIntensity={0.35}>
      <group
        ref={groupRef}
        onClick={onToggle}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <mesh>
          <boxGeometry args={[3.9, 2.14, 0.04]} />
          <meshStandardMaterial color="#b89446" metalness={0.85} roughness={0.3} />
        </mesh>

        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[3.88, 2.12]} />
          <meshPhysicalMaterial
            map={frontTex}
            roughness={0.42}
            metalness={0.18}
            clearcoat={0.35}
            clearcoatRoughness={0.28}
          />
        </mesh>

        <mesh position={[0, 0, -0.022]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[3.88, 2.12]} />
          <meshStandardMaterial map={backTex} roughness={0.72} metalness={0.05} />
        </mesh>
      </group>
    </Float>
  );
}

function CssFallbackTicket({ flipped, onToggle }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setTilt({ x: -ny * 8, y: nx * 12 });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      onClick={onToggle}
      className="flex h-[320px] w-full cursor-pointer items-center justify-center px-2 sm:h-[370px]"
      style={{ perspective: '1100px' }}
    >
      <div
        className="relative w-full max-w-[460px] transition-transform duration-500 ease-out"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y + (flipped ? 180 : 0)}deg)`,
        }}
      >
        <div
          className="rounded-xl border-2 border-[#c8a656] bg-[#12141d] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
          style={{ backfaceVisibility: 'hidden' }}
        >
          <div className="flex items-stretch justify-between gap-4 border border-[#c8a656]/35 p-4">
            <div className="flex-1">
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#c8a656]">
                VELVET &amp; REEL • ROYAL CINEMA SOCIETY
              </p>
              <h3 className="mt-3 font-serif text-2xl font-bold leading-tight text-[#f8f6f0]">
                Midnight 35mm:
                <br />
                Velvet Dreams
              </h3>
              <p className="mt-2 text-xs text-slate-400">
                Grand Imperial Theatre • Screen 1 (35mm)
              </p>
              <div className="mt-5 grid grid-cols-3 gap-2 font-mono text-[11px]">
                <div>
                  <p className="text-[#c8a656]">DATE</p>
                  <p className="font-semibold text-white">28 DEC</p>
                </div>
                <div>
                  <p className="text-[#c8a656]">TIME</p>
                  <p className="font-semibold text-white">21:00</p>
                </div>
                <div>
                  <p className="text-[#c8a656]">SEAT</p>
                  <p className="font-semibold text-white">BOX B-12</p>
                </div>
              </div>
            </div>

            <div className="flex w-24 flex-col justify-between border-l-2 border-dashed border-[#c8a656]/45 pl-3 font-mono">
              <div>
                <p className="text-[10px] text-[#c8a656]">STUB</p>
                <p className="mt-1 font-serif text-xl font-bold text-white">₹450.00</p>
              </div>
              <div className="text-[10px] text-slate-400">
                <p>ROW B</p>
                <p>SEAT 12</p>
              </div>
              <p className="text-[9px] text-[#c8a656]">VR-35MM-0950</p>
            </div>
          </div>
        </div>

        <div
          className="absolute inset-0 flex flex-col justify-center rounded-xl border-2 border-[#c8a656] bg-[#f4efe4] p-5 text-[#181a24] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
          style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          <div className="border border-[#c8a656]/45 p-4">
            <p className="font-mono text-[10px] font-semibold tracking-[0.2em] text-[#5c1934]">
              MEMORY TICKET • COLLECTOR EDITION
            </p>
            <p className="mt-4 font-serif text-xl italic text-[#181a24]">
              “Doors open 30 minutes prior to the 35mm feature presentation.”
            </p>
            <p className="mt-3 text-xs text-slate-600">
              Present this pass at the Royal Circle entrance.
            </p>
            <div className="mt-6 flex items-center justify-between border-t border-dashed border-[#b8b0a0] pt-3 font-mono text-xs font-semibold text-[#5c1934]">
              <span>ADMIT ONE</span>
              <span>N°000950</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HolographicTicket3D() {
  const pointer = useRef({ x: 0, y: 0 });
  const [flipped, setFlipped] = useState(false);
  const webglSupported = useMemo(() => isWebGLAvailable(), []);

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      y: -(((e.clientY - rect.top) / rect.height) * 2 - 1),
    };
  };

  const toggleFlipped = () => setFlipped((prev) => !prev);
  const fallbackElement = <CssFallbackTicket flipped={flipped} onToggle={toggleFlipped} />;

  return (
    <div className="relative select-none">
      {webglSupported ? (
        <TicketErrorBoundary fallback={fallbackElement}>
          <div
            onMouseMove={handlePointerMove}
            onMouseLeave={() => {
              pointer.current = { x: 0, y: 0 };
            }}
            className="h-[320px] w-full cursor-pointer sm:h-[370px]"
          >
            <Canvas camera={{ position: [0, 0.1, 4.7], fov: 38 }} dpr={[1, 2]}>
              <ambientLight intensity={1.1} />
              <directionalLight position={[4, 6, 5]} intensity={1.8} color="#fff8eb" />
              <directionalLight position={[-4, -2, 3]} intensity={0.7} color="#c7d2fe" />
              <TicketMesh
                pointer={pointer}
                flipped={flipped}
                onToggle={toggleFlipped}
              />
              <ContactShadows
                position={[0, -1.35, 0]}
                opacity={0.45}
                scale={7}
                blur={2.4}
                far={3}
                color="#000000"
              />
            </Canvas>
          </div>
        </TicketErrorBoundary>
      ) : (
        fallbackElement
      )}

      <div className="mt-1 flex items-center justify-center gap-4 text-xs text-slate-400">
        <span>Move cursor to tilt</span>
        <span>•</span>
        <button
          type="button"
          onClick={toggleFlipped}
          className="font-medium text-[#d4af37] transition hover:text-[#ebd07a]"
        >
          {flipped ? 'Show front ticket' : 'Flip ticket'}
        </button>
      </div>
    </div>
  );
}
