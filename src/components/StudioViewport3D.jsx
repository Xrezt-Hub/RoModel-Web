import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const TONE_MAP = {
  ACES: THREE.ACESFilmicToneMapping,
  AgX: THREE.AgXToneMapping,
  Filmic: THREE.CineonToneMapping,
  Linear: THREE.LinearToneMapping,
};

export default function StudioViewport3D({
  toneMapping = 'ACES',
  wireframe = false,
  bloomGlow = true,
  roughness = 0.22,
  metalness = 0.88,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({ toneMapping, wireframe, bloomGlow, roughness, metalness });
  const materialRef = useRef(null);
  const rendererRef = useRef(null);
  const keyLightRef = useRef(null);

  useEffect(() => {
    stateRef.current = { toneMapping, wireframe, bloomGlow, roughness, metalness };
    if (materialRef.current) {
      materialRef.current.wireframe = wireframe;
      materialRef.current.roughness = roughness;
      materialRef.current.metalness = metalness;
      materialRef.current.emissiveIntensity = bloomGlow ? 0.22 : 0.04;
      materialRef.current.needsUpdate = true;
    }
    if (rendererRef.current) {
      rendererRef.current.toneMapping = TONE_MAP[toneMapping] || THREE.ACESFilmicToneMapping;
      rendererRef.current.toneMappingExposure = bloomGlow ? 1.25 : 0.95;
    }
    if (keyLightRef.current) {
      keyLightRef.current.intensity = bloomGlow ? 3.2 : 2.1;
    }
  }, [toneMapping, wireframe, bloomGlow, roughness, metalness]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0d0f14, 0.085);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.4, 5.2);
    camera.lookAt(0, 0.1, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = TONE_MAP[stateRef.current.toneMapping] || THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Studio Grid Floor
    const grid = new THREE.GridHelper(22, 26, 0xea7600, 0x232938);
    grid.position.y = -1.65;
    grid.material.transparent = true;
    grid.material.opacity = 0.45;
    scene.add(grid);

    // Axis gizmo lines
    const axes = new THREE.AxesHelper(1.1);
    axes.position.set(-2.3, -1.64, -1.2);
    scene.add(axes);

    // Hero PBR Sculpted TorusKnot
    const knotGeo = new THREE.TorusKnotGeometry(1.05, 0.34, 180, 32);
    const knotMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#E2E8F0'),
      metalness: stateRef.current.metalness,
      roughness: stateRef.current.roughness,
      wireframe: stateRef.current.wireframe,
      emissive: new THREE.Color('#EA7600'),
      emissiveIntensity: 0.22,
    });
    materialRef.current = knotMat;
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    knotMesh.position.y = 0.15;
    scene.add(knotMesh);

    // Subtle Orbiting Wireframe Cage (Blender Edit-Mode vibe)
    const cageGeo = new THREE.IcosahedronGeometry(1.95, 1);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    cageMesh.position.y = 0.15;
    scene.add(cageMesh);

    // 3-Point Filament-style Studio Lighting
    const ambient = new THREE.AmbientLight(0x8fa8c8, 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xff9429, 3.2);
    keyLight.position.set(4.5, 5.5, 4.0);
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const rimLight = new THREE.PointLight(0x38bdf8, 8.5, 18);
    rimLight.position.set(-4.2, 2.2, -2.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xea7600, 4.0, 14);
    fillLight.position.set(2.5, -1.5, 3.2);
    scene.add(fillLight);

    // Drag-to-orbit interaction
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let targetRotY = 0.4;
    let targetRotX = 0.15;

    const onPointerDown = (e) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      targetRotY += dx * 0.008;
      targetRotX = Math.max(-1.1, Math.min(1.1, targetRotX + dy * 0.008));
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    const el = renderer.domElement;
    el.style.cursor = 'grab';
    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      if (!isDragging) {
        targetRotY += dt * 0.35;
      }
      knotMesh.rotation.y += (targetRotY - knotMesh.rotation.y) * 0.08;
      knotMesh.rotation.x += (targetRotX - knotMesh.rotation.x) * 0.08;
      cageMesh.rotation.y -= dt * 0.12;
      cageMesh.rotation.z += dt * 0.08;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      knotGeo.dispose();
      knotMat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      renderer.dispose();
      if (container.contains(el)) container.removeChild(el);
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full touch-none select-none" />;
}
