import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function ViewportHero3D() {
  const mountRef = useRef(null);
  const [wireframe, setWireframe] = useState(false);
  const [shadingMode, setShadingMode] = useState('PBR'); // PBR | MATCAP | CLAY
  const stateRef = useRef({ wireframe: false, shadingMode: 'PBR' });

  useEffect(() => {
    stateRef.current = { wireframe, shadingMode };
  }, [wireframe, shadingMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 1.45, 5.2);
    camera.lookAt(0, 0.1, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    // Blender-style studio grid floor
    const grid = new THREE.GridHelper(16, 24, 0x38bdf8, 0x1e2636);
    grid.position.y = -1.45;
    grid.material.opacity = 0.45;
    grid.material.transparent = true;
    scene.add(grid);

    // Axis lines (X amber/red, Z cyan/blue)
    const xMat = new THREE.LineBasicMaterial({ color: 0xea7600, transparent: true, opacity: 0.7 });
    const xGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-8, -1.44, 0),
      new THREE.Vector3(8, -1.44, 0),
    ]);
    scene.add(new THREE.Line(xGeo, xMat));

    const zMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 });
    const zGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -1.44, -8),
      new THREE.Vector3(0, -1.44, 8),
    ]);
    scene.add(new THREE.Line(zGeo, zMat));

    // Hero sculptural PBR mesh group
    const group = new THREE.Group();
    scene.add(group);

    const coreGeo = new THREE.TorusKnotGeometry(1.05, 0.34, 180, 32);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4f0,
      metalness: 0.85,
      roughness: 0.18,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    group.add(coreMesh);

    const ringGeo = new THREE.TorusGeometry(1.85, 0.025, 16, 100);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xea7600,
      emissive: 0xea7600,
      emissiveIntensity: 0.5,
      metalness: 0.6,
      roughness: 0.3,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2.6;
    group.add(ringMesh);

    const cageGeo = new THREE.IcosahedronGeometry(1.62, 1);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    group.add(cageMesh);

    // Studio 3-point Filament-inspired lighting
    const ambient = new THREE.AmbientLight(0x94a3b8, 0.5);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xff9a3c, 3.2);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.8);
    rimLight.position.set(-5, 3, -3);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xffffff, 1.4, 20);
    fillLight.position.set(0, -2, 4);
    scene.add(fillLight);

    // Pointer drag orbit
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let targetRotY = 0;
    let targetRotX = 0.2;

    const onPointerDown = (e) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e) => {
      if (!isDragging) return;
      targetRotY += (e.clientX - prevX) * 0.008;
      targetRotX = Math.max(-0.9, Math.min(0.9, targetRotX + (e.clientY - prevY) * 0.006));
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      const { wireframe: wf, shadingMode: mode } = stateRef.current;
      coreMat.wireframe = wf;

      if (mode === 'PBR') {
        coreMat.color.setHex(0xdbe4f0);
        coreMat.metalness = 0.86;
        coreMat.roughness = 0.16;
      } else if (mode === 'CLAY') {
        coreMat.color.setHex(0xc96f53);
        coreMat.metalness = 0.05;
        coreMat.roughness = 0.72;
      } else {
        coreMat.color.setHex(0x38bdf8);
        coreMat.metalness = 0.95;
        coreMat.roughness = 0.08;
      }

      if (!isDragging) {
        targetRotY += 0.0045;
      }

      group.rotation.y += (targetRotY - group.rotation.y) * 0.08;
      group.rotation.x += (targetRotX - group.rotation.x) * 0.08;
      group.position.y = Math.sin(t * 1.4) * 0.1 + 0.1;
      ringMesh.rotation.z = t * 0.35;
      cageMesh.rotation.y = -t * 0.18;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      coreGeo.dispose();
      coreMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, []);

  return (
    <div className="relative h-[380px] w-full overflow-hidden rounded-2xl border border-[#232938] bg-[#0B0D12] sm:h-[440px]">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top-left Blender-style viewport HUD */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-lg border border-white/10 bg-[#0D0F14]/80 px-3 py-1.5 font-mono text-[11px] text-slate-300 backdrop-blur-md">
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <span>Filament 1.69.5</span>
        <span className="text-slate-600">|</span>
        <span className="text-[#38BDF8]">Vulkan PBR</span>
      </div>

      {/* Top-right interactive shading pills */}
      <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0D0F14]/85 p-1 backdrop-blur-md">
        {['PBR', 'CLAY', 'CHROME'].map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => setShadingMode(mode)}
            className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition ${
              shadingMode === mode
                ? 'bg-[#EA7600] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {mode}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setWireframe((v) => !v)}
          className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition ${
            wireframe
              ? 'bg-[#38BDF8] text-slate-950 font-semibold'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          WIRE
        </button>
      </div>

      {/* Bottom hint */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between font-mono text-[11px] text-slate-400">
        <span>Drag to orbit viewport</span>
        <span>4096px 4-Cascade Shadows</span>
      </div>
    </div>
  );
}
