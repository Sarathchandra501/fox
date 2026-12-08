import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import * as THREE from 'three';

function createGlowSpriteTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.22)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Full-viewport responsive Three.js 3D background with luminous sprite particle waves,
 * floating 3D crystalline prisms, route-aware camera transitions, and scroll-linked depth.
 */
const Ambient3DBackground = () => {
  const mountRef = useRef(null);
  const location = useLocation();
  const routeRef = useRef(location.pathname);
  const [webglActive, setWebglActive] = useState(true);

  useEffect(() => {
    routeRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    const container = mountRef.current;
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
      setWebglActive(false);
      return;
    }

    const isMobile = window.innerWidth < 768;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x041221, 0.032);

    const camera = new THREE.PerspectiveCamera(
      isMobile ? 54 : 46,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 0.4, isMobile ? 15.5 : 13.5);

    // Vivid studio lighting
    const ambient = new THREE.AmbientLight(0xcbe7ff, 0.7);
    scene.add(ambient);

    const cyanLight = new THREE.PointLight(0x38bdf8, 55, 36, 1.4);
    cyanLight.position.set(6, 5, 7);
    scene.add(cyanLight);

    const goldLight = new THREE.PointLight(0xc68a2b, 48, 36, 1.4);
    goldLight.position.set(-7, -3, 6);
    scene.add(goldLight);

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

    const glowTex = createGlowSpriteTexture();
    if (glowTex) textures.push(glowTex);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // 1. 3D Undulating Wave Particle Mesh (Crisp Luminous Orbs)
    const cols = isMobile ? 28 : 44;
    const rows = isMobile ? 18 : 26;
    const waveCount = cols * rows;
    const wavePositions = new Float32Array(waveCount * 3);
    const waveColors = new Float32Array(waveCount * 3);
    const baseXZ = [];

    const colCyan = new THREE.Color(0x38bdf8);
    const colGold = new THREE.Color(0xe0a648);
    const colIce = new THREE.Color(0xe0f2fe);

    let idx = 0;
    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const x = (ix - cols / 2) * 0.65;
        const z = (iz - rows / 2) * 0.65 - 2.5;
        const i3 = idx * 3;
        wavePositions[i3] = x;
        wavePositions[i3 + 1] = -2.6;
        wavePositions[i3 + 2] = z;
        baseXZ.push({ x, z, ix, iz });

        const blend = (ix / cols + iz / rows) * 0.5;
        const c =
          blend > 0.68
            ? colGold
            : blend > 0.35
              ? colCyan
              : colIce;
        waveColors[i3] = c.r;
        waveColors[i3 + 1] = c.g;
        waveColors[i3 + 2] = c.b;
        idx++;
      }
    }

    const waveGeo = trackGeo(new THREE.BufferGeometry());
    waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePositions, 3));
    waveGeo.setAttribute('color', new THREE.BufferAttribute(waveColors, 3));

    const waveMat = trackMat(
      new THREE.PointsMaterial({
        size: isMobile ? 0.16 : 0.145,
        map: glowTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const wavePoints = new THREE.Points(waveGeo, waveMat);
    worldGroup.add(wavePoints);

    // 2. Depth Starfield / Ambient Luminous Motes
    const starCount = isMobile ? 180 : 340;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      starPos[i3] = (Math.random() - 0.5) * 32;
      starPos[i3 + 1] = (Math.random() - 0.5) * 20 + 2;
      starPos[i3 + 2] = (Math.random() - 0.5) * 20 - 4;
      const c = Math.random() < 0.32 ? colGold : colCyan;
      starCol[i3] = c.r;
      starCol[i3 + 1] = c.g;
      starCol[i3 + 2] = c.b;
    }
    const starGeo = trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.11,
        map: glowTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const stars = new THREE.Points(starGeo, starMat);
    worldGroup.add(stars);

    // 3. Floating 3D Architectural Polyhedra (Prisms & Wireframe Lattices)
    const prisms = [];
    const prismSpecs = [
      { geo: new THREE.IcosahedronGeometry(1.15, 0), pos: [-6.5, 2.4, -3.5], color: 0x38bdf8, speed: 0.32 },
      { geo: new THREE.OctahedronGeometry(0.95, 0), pos: [6.8, 1.8, -4.2], color: 0xc68a2b, speed: 0.41 },
      { geo: new THREE.IcosahedronGeometry(0.8, 0), pos: [-5.2, -2.1, -2.5], color: 0xc68a2b, speed: 0.36 },
      { geo: new THREE.OctahedronGeometry(1.25, 0), pos: [5.6, -2.4, -5.0], color: 0x38bdf8, speed: 0.28 },
      { geo: new THREE.TetrahedronGeometry(0.75, 0), pos: [0.5, 3.8, -6.5], color: 0x7dd3fc, speed: 0.45 }
    ];

    const solidMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0b2a47,
        metalness: 0.72,
        roughness: 0.22,
        clearcoat: 0.85,
        transparent: true,
        opacity: 0.72,
        flatShading: true
      })
    );

    prismSpecs.forEach((spec, i) => {
      const geo = trackGeo(spec.geo);
      const edgeGeo = trackGeo(new THREE.EdgesGeometry(geo));
      const edgeMat = trackMat(
        new THREE.LineBasicMaterial({ color: spec.color, transparent: true, opacity: 0.75 })
      );

      const g = new THREE.Group();
      g.add(new THREE.Mesh(geo, solidMat), new THREE.LineSegments(edgeGeo, edgeMat));
      g.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      worldGroup.add(g);
      prisms.push({
        group: g,
        baseX: spec.pos[0],
        baseY: spec.pos[1],
        baseZ: spec.pos[2],
        speed: spec.speed,
        phase: i * 1.3
      });
    });

    // Pointer & Scroll State
    let pointerX = 0;
    let pointerY = 0;
    let scrollFactor = 0;
    let scrollVel = 0;
    let lastScrollY = window.scrollY;

    const onPointerMove = (e) => {
      pointerX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };

    const onScroll = () => {
      const y = window.scrollY;
      scrollVel = THREE.MathUtils.clamp((y - lastScrollY) * 0.004, -0.35, 0.35);
      lastScrollY = y;
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      scrollFactor = y / max;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      const mobileNow = w < 768;
      camera.fov = mobileNow ? 54 : 46;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const onContextLost = (e) => {
      e.preventDefault();
      setWebglActive(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = reducedMotion ? 0 : clock.getElapsedTime();
      const route = routeRef.current;

      scrollVel = THREE.MathUtils.lerp(scrollVel, 0, 0.08);

      // Smooth route-based 3D transitions
      let routeTiltY = 0;
      let routeCamZ = window.innerWidth < 768 ? 15.5 : 13.5;
      if (route.startsWith('/services')) {
        routeTiltY = 0.28;
        routeCamZ -= 1.0;
        goldLight.intensity = THREE.MathUtils.lerp(goldLight.intensity, 64, 0.05);
        cyanLight.intensity = THREE.MathUtils.lerp(cyanLight.intensity, 48, 0.05);
      } else if (route.startsWith('/internships')) {
        routeTiltY = -0.28;
        routeCamZ -= 0.7;
        goldLight.intensity = THREE.MathUtils.lerp(goldLight.intensity, 42, 0.05);
        cyanLight.intensity = THREE.MathUtils.lerp(cyanLight.intensity, 68, 0.05);
      } else {
        goldLight.intensity = THREE.MathUtils.lerp(goldLight.intensity, 48, 0.05);
        cyanLight.intensity = THREE.MathUtils.lerp(cyanLight.intensity, 56, 0.05);
      }

      // Animate 3D undulating wave particles
      if (!reducedMotion) {
        const posAttr = waveGeo.attributes.position;
        const arr = posAttr.array;
        for (let i = 0; i < baseXZ.length; i++) {
          const { ix, iz } = baseXZ[i];
          const waveY =
            Math.sin(ix * 0.28 + t * 1.15) * 0.42 +
            Math.cos(iz * 0.34 + t * 0.95) * 0.36;
          arr[i * 3 + 1] = -2.4 + waveY;
        }
        posAttr.needsUpdate = true;
      }

      // Smoothly transition world orientation on scroll + route + pointer
      const targetGroupRotY = routeTiltY + pointerX * 0.14 + scrollFactor * 0.45;
      const targetGroupRotX = pointerY * 0.08 + scrollVel * 0.35 - scrollFactor * 0.16;

      worldGroup.rotation.y = THREE.MathUtils.lerp(worldGroup.rotation.y, targetGroupRotY, 0.045);
      worldGroup.rotation.x = THREE.MathUtils.lerp(worldGroup.rotation.x, targetGroupRotX, 0.045);

      // Animate floating 3D crystalline prisms
      prisms.forEach((p) => {
        p.group.rotation.x = t * p.speed + p.phase;
        p.group.rotation.y = t * p.speed * 1.25 + scrollFactor * 2.4;
        p.group.position.y =
          p.baseY + Math.sin(t * 0.75 + p.phase) * 0.45 - scrollFactor * 1.6;
        p.group.position.x = p.baseX + pointerX * 0.35;
      });

      stars.rotation.y = t * 0.015;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointerX * 0.55, 0.04);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.4 - pointerY * 0.35, 0.04);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, routeCamZ, 0.04);
      camera.lookAt(0, -0.3, -2);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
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

  if (!webglActive) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-br from-[#041221] via-[#072740] to-[#0b2e47]"
      />
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full overflow-hidden"
    />
  );
};

export default Ambient3DBackground;
