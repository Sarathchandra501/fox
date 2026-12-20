import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createOrbTexture, createSculptedFoxCore } from './digifoxMeshBuilder';
import { isSoftwareWebGL } from '../../utils/webglCapability';

const Digifox3DStage = () => {
  const containerRef = useRef(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isSoftwareWebGL()) {
      setWebglReady(false);
      return;
    }
    const isLowCore =
      typeof navigator !== 'undefined' &&
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency > 0 &&
      navigator.hardwareConcurrency <= 4;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isLowCore,
        alpha: true,
        powerPreference: isLowCore ? 'default' : 'high-performance',
        stencil: false
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowCore ? 1 : 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.domElement.style.background = 'transparent';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 0.15, 7.4);

    // Lightweight 2-light Studio Rim & Key Lighting (cyan hemisphere + gold directional)
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x0b2a47, 1.55);
    scene.add(hemiLight);

    const keyDir = new THREE.DirectionalLight(0xe0a648, 2.1);
    keyDir.position.set(-4.2, 5.2, 5.0);
    scene.add(keyDir);

    const geometries = [];
    const materials = [];
    const textures = [];
    const trackGeo = (g) => {
      geometries.push(g);
      return g;
    };
    const trackMat = (m) => {
      materials.push(m);
      return m;
    };

    const orbTex = createOrbTexture();
    if (orbTex) textures.push(orbTex);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Sculpted DigiFox Geometric Core
    const { foxGroup, goldMat, cyanGlowMat } = createSculptedFoxCore(trackGeo, trackMat);
    rootGroup.add(foxGroup);

    // Floating Architectural Field Slabs
    const slabs = [];
    const slabGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.74, 0.045));
    const slabEdgeGeo = trackGeo(new THREE.EdgesGeometry(slabGeo));
    const slabMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        metalness: 0.45,
        roughness: 0.14,
        transparent: true,
        opacity: 0.58
      })
    );
    const slabEdgeMat = trackMat(
      new THREE.LineBasicMaterial({ color: 0xe0a648, transparent: true, opacity: 0.72 })
    );

    const slabLayouts = [
      {
        software: new THREE.Vector3(-1.95, 1.1, -0.5),
        growth: new THREE.Vector3(-2.15, 0.45, 0.55),
        creative: new THREE.Vector3(-1.5, 1.4, -0.2),
        training: new THREE.Vector3(-2.0, -0.8, 0.4)
      },
      {
        software: new THREE.Vector3(2.05, -0.85, -0.45),
        growth: new THREE.Vector3(2.1, 0.95, -0.35),
        creative: new THREE.Vector3(1.85, -1.25, 0.35),
        training: new THREE.Vector3(1.95, 0.75, 0.5)
      },
      {
        software: new THREE.Vector3(1.65, 1.25, -1.1),
        growth: new THREE.Vector3(-1.6, -1.25, -0.6),
        creative: new THREE.Vector3(2.15, 0.85, -0.7),
        training: new THREE.Vector3(0.1, 1.75, -0.8)
      }
    ];

    slabLayouts.forEach((layout, i) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(slabGeo, slabMat), new THREE.LineSegments(slabEdgeGeo, slabEdgeMat));
      g.position.copy(layout.software);
      g.rotation.set(0.14 * (i % 2 === 0 ? 1 : -1), -0.3 + i * 0.25, 0.08);
      rootGroup.add(g);
      slabs.push({ group: g, layout, phase: i * 1.5 });
    });

    // 3-Ring Gyroscopic Orbital System + Orbiting Satellite Nodes
    const ring1 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.04, 0.022, 12, 108)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 }))
    );
    ring1.rotation.set(Math.PI * 0.36, Math.PI * 0.15, 0);
    rootGroup.add(ring1);

    const ring2 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.46, 0.018, 12, 112)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.62 }))
    );
    ring2.rotation.set(-Math.PI * 0.34, -Math.PI * 0.24, 0);
    rootGroup.add(ring2);

    const satellites = [];
    const satGeo = trackGeo(new THREE.OctahedronGeometry(0.13, 0));
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(satGeo, i % 2 === 0 ? cyanGlowMat : goldMat);
      rootGroup.add(m);
      satellites.push({
        mesh: m,
        radius: 2.1 + (i % 2) * 0.42,
        speed: 0.55 + i * 0.12,
        phase: (i * Math.PI) / 2,
        tilt: (i % 2 === 0 ? 1 : -1) * 0.55
      });
    }

    // Crisp Luminous Orb Particle Halo
    const particleCount = 260;
    const pos = new Float32Array(particleCount * 3);
    const col = new Float32Array(particleCount * 3);
    const cCyan = new THREE.Color(0x38bdf8);
    const cGold = new THREE.Color(0xe0a648);
    for (let i = 0; i < particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10.5;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 7.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1.5;
      const c = Math.random() < 0.35 ? cGold : cCyan;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const pGeo = trackGeo(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const particles = new THREE.Points(
      pGeo,
      trackMat(
        new THREE.PointsMaterial({
          size: 0.12,
          map: orbTex || undefined,
          vertexColors: true,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      )
    );
    scene.add(particles);

    // Interactive Drag with Damped Momentum + Touch Pulse + Pointer Parallax
    let pointerX = 0;
    let pointerY = 0;
    let isDragging = false;
    let activePointerId = null;
    let prevX = 0;
    let prevY = 0;
    let dragRotY = 0;
    let dragRotX = 0;
    let velY = 0;
    let velX = 0;
    let tapPulse = 0;

    let cachedRect = null;
    const refreshCachedRect = () => {
      cachedRect = container.getBoundingClientRect();
    };
    const updateNormalizedCoords = (clientX, clientY) => {
      const rect = cachedRect || container.getBoundingClientRect();
      cachedRect = rect;
      if (rect.width > 0 && rect.height > 0) {
        pointerX = THREE.MathUtils.clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        pointerY = THREE.MathUtils.clamp(((clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      }
    };
    container.addEventListener('pointerenter', refreshCachedRect, { passive: true });
    window.addEventListener('resize', refreshCachedRect, { passive: true });

    const onPointerMove = (e) => {
      if (isDragging && (activePointerId === null || e.pointerId === activePointerId)) {
        updateNormalizedCoords(e.clientX, e.clientY);
        const sensitivity = e.pointerType === 'touch' ? 0.014 : 0.011;
        const dx = (e.clientX - prevX) * sensitivity;
        const dy = (e.clientY - prevY) * (sensitivity * 0.72);
        dragRotY += dx;
        dragRotX = Math.max(-0.75, Math.min(0.75, dragRotX + dy));
        velY = THREE.MathUtils.clamp(dx * 0.9, -0.22, 0.22);
        velX = THREE.MathUtils.clamp(dy * 0.65, -0.14, 0.14);
        prevX = e.clientX;
        prevY = e.clientY;
      } else if (e.pointerType !== 'touch') {
        updateNormalizedCoords(e.clientX, e.clientY);
      }
    };

    const onPointerDown = (e) => {
      isDragging = true;
      activePointerId = e.pointerId ?? null;
      prevX = e.clientX;
      prevY = e.clientY;
      velY = 0;
      velX = 0;
      tapPulse = 1;
      updateNormalizedCoords(e.clientX, e.clientY);
    };

    const onPointerEnd = (e) => {
      if (activePointerId === null || e.pointerId === undefined || e.pointerId === activePointerId) {
        isDragging = false;
        activePointerId = null;
      }
    };

    container.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerEnd, { passive: true });
    window.addEventListener('pointercancel', onPointerEnd, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const onContextLost = (e) => {
      e.preventDefault();
      setWebglReady(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let lastFrameTime = performance.now();
    const tempVec = new THREE.Vector3();
    let elapsedTime = 0;
    let frameId = 0;
    let inView = true;
    let isDisposed = false;

    const stopLoop = () => {
      if (frameId !== 0) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const startLoop = () => {
      if (isDisposed || frameId !== 0 || !inView || document.hidden) return;
      lastFrameTime = performance.now();
      frameId = requestAnimationFrame(animate);
    };

    const visObserver = new IntersectionObserver(
      (entries) => {
        const visibleNow = entries[0]?.isIntersecting ?? true;
        inView = visibleNow;
        if (visibleNow && !document.hidden) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.02 }
    );
    visObserver.observe(container);

    const onVisibilityChange = () => {
      if (!document.hidden && inView) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    function animate() {
      if (isDisposed || !inView || document.hidden) {
        frameId = 0;
        return;
      }
      const now = performance.now();
      const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;
      if (!reducedMotion) {
        elapsedTime += dt;
      }
      const t = elapsedTime;

      const rotLerp = 1 - Math.exp(-5.2 * dt);
      const lightLerp = 1 - Math.exp(-4.0 * dt);
      const slabLerp = 1 - Math.exp(-3.8 * dt);

      if (!isDragging) {
        const damping60 = Math.pow(0.93, dt * 60);
        dragRotY += velY * (dt * 60);
        dragRotX = Math.max(-0.75, Math.min(0.75, dragRotX + velX * (dt * 60)));
        velY *= damping60;
        velX *= Math.pow(0.92, dt * 60);
      }

      tapPulse = THREE.MathUtils.lerp(tapPulse, 0, 1 - Math.exp(-7 * dt));
      const scalePulse = 1 + tapPulse * 0.06;
      foxGroup.scale.setScalar(scalePulse);

      const targetRotY =
        t * 0.26 + pointerX * 0.42 + dragRotY + Math.sin(t * 0.5) * 0.14;
      const targetRotX = pointerY * 0.24 + dragRotX + Math.sin(t * 0.35) * 0.06;

      foxGroup.rotation.y = THREE.MathUtils.lerp(foxGroup.rotation.y, targetRotY, rotLerp);
      foxGroup.rotation.x = THREE.MathUtils.lerp(foxGroup.rotation.x, targetRotX, rotLerp);
      foxGroup.position.y = Math.sin(t * 1.2) * 0.12;

      keyDir.intensity = THREE.MathUtils.lerp(keyDir.intensity, 2.1 + tapPulse * 0.9, lightLerp);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, 1.55 + tapPulse * 0.45, lightLerp);

      slabs.forEach((s) => {
        const target = s.layout.software;
        tempVec.copy(target);
        tempVec.y += Math.sin(t * 1.0 + s.phase) * 0.09;
        s.group.position.lerp(tempVec, slabLerp);
        s.group.rotation.y = THREE.MathUtils.lerp(
          s.group.rotation.y,
          Math.sin(t * 0.4 + s.phase) * 0.32,
          slabLerp
        );
      });

      satellites.forEach((sat) => {
        const angle = t * sat.speed + sat.phase;
        sat.mesh.position.set(
          Math.cos(angle) * sat.radius,
          Math.sin(angle * 1.2) * sat.tilt,
          Math.sin(angle) * sat.radius
        );
        sat.mesh.rotation.x = t * 1.1;
        sat.mesh.rotation.y = t * 1.3;
      });

      ring1.rotation.z = t * 0.42;
      ring1.rotation.x = Math.PI * 0.36 + Math.sin(t * 0.35) * 0.16;
      ring1.rotation.y = Math.PI * 0.15 + pointerX * 0.22;
      ring2.rotation.y = -Math.PI * 0.24 + Math.cos(t * 0.28) * 0.18;
      ring2.rotation.x = -Math.PI * 0.34 + pointerY * 0.16;
      ring2.rotation.z = -t * 0.2;
      particles.rotation.y = t * 0.03;

      renderer.render(scene, camera);

      if (!isDisposed && inView && !document.hidden) {
        frameId = requestAnimationFrame(animate);
      } else {
        frameId = 0;
      }
    }

    renderer.render(scene, camera);
    startLoop();

    return () => {
      isDisposed = true;
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      visObserver.disconnect();
      resizeObserver.disconnect();
      container.removeEventListener('pointerenter', refreshCachedRect);
      window.removeEventListener('resize', refreshCachedRect);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (typeof renderer.forceContextLoss === 'function') {
        renderer.forceContextLoss();
      }
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (!webglReady) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-transparent p-8">
        <img
          src="/digifox-icon-320.webp"
          width="160"
          height="160"
          decoding="async"
          alt="DigiFox 3D Crest"
          className="w-36 h-36 sm:w-40 sm:h-40 rounded-full object-cover border-2 border-[#38bdf8]/60 shadow-2xl"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      title="Drag to orbit the 3D DigiFox Core"
      className="w-full h-full bg-transparent touch-pan-y cursor-grab active:cursor-grabbing"
    />
  );
};

export default Digifox3DStage;
