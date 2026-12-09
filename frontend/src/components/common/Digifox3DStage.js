import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function createOrbTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const Digifox3DStage = ({ activeField = 'software' }) => {
  const containerRef = useRef(null);
  const fieldRef = useRef(activeField);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    fieldRef.current = activeField;
  }, [activeField]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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

    // Crisp Studio Rim & Key Lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.85);
    scene.add(ambient);

    const cyanKey = new THREE.PointLight(0x38bdf8, 56, 28, 1.35);
    cyanKey.position.set(4.5, 3.8, 5.4);
    scene.add(cyanKey);

    const goldRim = new THREE.PointLight(0xc68a2b, 48, 28, 1.35);
    goldRim.position.set(-4.6, -2.4, 4.6);
    scene.add(goldRim);

    const topDir = new THREE.DirectionalLight(0xffffff, 1.65);
    topDir.position.set(0.5, 7, 5);
    scene.add(topDir);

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
    const foxGroup = new THREE.Group();
    rootGroup.add(foxGroup);

    const shellMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0a2540,
        metalness: 0.78,
        roughness: 0.2,
        clearcoat: 0.95,
        clearcoatRoughness: 0.12,
        flatShading: true
      })
    );

    const cyberEdgeMat = trackMat(
      new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.88
      })
    );

    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0a648,
        emissive: 0xb45309,
        emissiveIntensity: 0.55,
        metalness: 0.72,
        roughness: 0.22,
        flatShading: true
      })
    );

    const cyanGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.5,
        metalness: 0.3,
        roughness: 0.16
      })
    );

    const headGeo = trackGeo(new THREE.IcosahedronGeometry(1.12, 0));
    const headMesh = new THREE.Mesh(headGeo, shellMat);
    headMesh.scale.set(1.04, 0.94, 1.06);
    foxGroup.add(headMesh);

    const headEdges = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(headGeo)), cyberEdgeMat);
    headEdges.scale.set(1.055, 0.955, 1.075);
    foxGroup.add(headEdges);

    const earGeo = trackGeo(new THREE.ConeGeometry(0.42, 1.08, 4));
    const leftEar = new THREE.Mesh(earGeo, shellMat);
    leftEar.position.set(-0.7, 1.02, -0.06);
    leftEar.rotation.set(0, 0.45, 0.36);
    foxGroup.add(leftEar);

    const rightEar = new THREE.Mesh(earGeo, shellMat);
    rightEar.position.set(0.7, 1.02, -0.06);
    rightEar.rotation.set(0, -0.45, -0.36);
    foxGroup.add(rightEar);

    const innerEarGeo = trackGeo(new THREE.ConeGeometry(0.21, 0.64, 4));
    const leftInnerEar = new THREE.Mesh(innerEarGeo, cyanGlowMat);
    leftInnerEar.position.set(-0.68, 0.98, 0.08);
    leftInnerEar.rotation.set(0, 0.45, 0.36);
    foxGroup.add(leftInnerEar);

    const rightInnerEar = new THREE.Mesh(innerEarGeo, cyanGlowMat);
    rightInnerEar.position.set(0.68, 0.98, 0.08);
    rightInnerEar.rotation.set(0, -0.45, -0.36);
    foxGroup.add(rightInnerEar);

    const snoutGeo = trackGeo(new THREE.ConeGeometry(0.44, 0.88, 4));
    const snout = new THREE.Mesh(snoutGeo, shellMat);
    snout.rotation.set(Math.PI / 2 + 0.16, 0, Math.PI / 4);
    snout.position.set(0, -0.2, 1.02);
    foxGroup.add(snout);

    const nose = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.13, 0)), goldMat);
    nose.position.set(0, -0.28, 1.48);
    foxGroup.add(nose);

    const eyeGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.07, 0.12));
    const leftEye = new THREE.Mesh(eyeGeo, cyanGlowMat);
    leftEye.position.set(-0.4, 0.14, 0.94);
    leftEye.rotation.set(0, -0.3, -0.2);
    foxGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, cyanGlowMat);
    rightEye.position.set(0.4, 0.14, 0.94);
    rightEye.rotation.set(0, 0.3, 0.2);
    foxGroup.add(rightEye);

    // Floating Architectural Field Slabs
    const slabs = [];
    const slabGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.74, 0.045));
    const slabEdgeGeo = trackGeo(new THREE.EdgesGeometry(slabGeo));
    const slabMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x1e3a5f,
        metalness: 0.4,
        roughness: 0.16,
        transparent: true,
        opacity: 0.58,
        clearcoat: 1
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

    // Gyroscopic Rings + Orbiting Satellite Nodes
    const ring1 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.08, 0.02, 12, 96)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.62 }))
    );
    ring1.rotation.set(Math.PI * 0.36, Math.PI * 0.15, 0);
    rootGroup.add(ring1);

    const ring2 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.5, 0.016, 12, 108)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xe0a648, transparent: true, opacity: 0.52 }))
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

    const updateNormalizedCoords = (clientX, clientY) => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointerX = THREE.MathUtils.clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        pointerY = THREE.MathUtils.clamp(((clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      }
    };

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

    const clock = new THREE.Clock();
    const tempVec = new THREE.Vector3();
    let elapsedTime = 0;
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!reducedMotion) {
        elapsedTime += dt;
      }
      const t = elapsedTime;
      const field = fieldRef.current;

      const rotLerp = 1 - Math.exp(-5.2 * dt);
      const lightLerp = 1 - Math.exp(-4.0 * dt);
      const slabLerp = 1 - Math.exp(-3.8 * dt);

      const fieldAngleOffset =
        field === 'software' ? 0 : field === 'growth' ? 0.6 : field === 'creative' ? -0.6 : 1.1;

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

      const targetRotY = pointerX * 0.4 + dragRotY + fieldAngleOffset + Math.sin(t * 0.45) * 0.18;
      const targetRotX = pointerY * 0.24 + dragRotX;

      foxGroup.rotation.y = THREE.MathUtils.lerp(foxGroup.rotation.y, targetRotY, rotLerp);
      foxGroup.rotation.x = THREE.MathUtils.lerp(foxGroup.rotation.x, targetRotX, rotLerp);
      foxGroup.position.y = Math.sin(t * 1.15) * 0.11;

      if (field === 'growth' || field === 'creative') {
        goldRim.intensity = THREE.MathUtils.lerp(goldRim.intensity, 66 + tapPulse * 18, lightLerp);
        cyanKey.intensity = THREE.MathUtils.lerp(cyanKey.intensity, 38 + tapPulse * 12, lightLerp);
      } else {
        goldRim.intensity = THREE.MathUtils.lerp(goldRim.intensity, 42 + tapPulse * 14, lightLerp);
        cyanKey.intensity = THREE.MathUtils.lerp(cyanKey.intensity, 62 + tapPulse * 18, lightLerp);
      }

      slabs.forEach((s) => {
        const target = s.layout[field] || s.layout.software;
        tempVec.copy(target);
        tempVec.y += Math.sin(t * 1.0 + s.phase) * 0.09;
        s.group.position.lerp(tempVec, slabLerp);
        s.group.rotation.y = THREE.MathUtils.lerp(
          s.group.rotation.y,
          Math.sin(t * 0.4 + s.phase) * 0.32 + fieldAngleOffset * 0.4,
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

      ring1.rotation.z = t * 0.28;
      ring2.rotation.z = -t * 0.2;
      particles.rotation.y = t * 0.03;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (!webglReady) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-transparent p-8">
        <img
          src="/digifox-icon.jpg"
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
