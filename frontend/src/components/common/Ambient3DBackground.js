import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import * as THREE from 'three';
import { isSoftwareWebGL } from '../../utils/webglCapability';

function createGlowSpriteTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.25, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.6, 'rgba(255, 255, 255, 0.28)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Full-viewport responsive Three.js 3D background with interactive cursor-ripple waves,
 * luminous orbital rings, floating crystalline geometry, and route-aware lighting.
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
    if (isSoftwareWebGL()) {
      setWebglActive(false);
      return;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        stencil: false
      });
    } catch {
      setWebglActive(false);
      return;
    }

    const isMobile = window.innerWidth < 768;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.32;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x041221, 0.026);

    const camera = new THREE.PerspectiveCamera(
      isMobile ? 55 : 46,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 0.55, isMobile ? 15.2 : 13.2);

    // Vivid studio rim lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.8);
    scene.add(ambient);

    const cyanLight = new THREE.PointLight(0x38bdf8, 68, 40, 1.3);
    cyanLight.position.set(6, 5.5, 7);
    scene.add(cyanLight);

    const goldLight = new THREE.PointLight(0xe0a648, 56, 40, 1.3);
    goldLight.position.set(-7, -2.5, 6);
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

    // 1. Responsive Interactive Wave Particle Field
    const cols = isMobile ? 30 : 48;
    const rows = isMobile ? 20 : 28;
    const waveCount = cols * rows;
    const wavePositions = new Float32Array(waveCount * 3);
    const waveColors = new Float32Array(waveCount * 3);
    const baseXZ = [];
    const sinX = new Float32Array(cols);
    const cosZ = new Float32Array(rows);

    const colCyan = new THREE.Color(0x38bdf8);
    const colGold = new THREE.Color(0xfbbf24);
    const colIce = new THREE.Color(0xe0f2fe);

    let idx = 0;
    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const x = (ix - cols / 2) * 0.62;
        const z = (iz - rows / 2) * 0.62 - 2.4;
        const i3 = idx * 3;
        wavePositions[i3] = x;
        wavePositions[i3 + 1] = -2.4;
        wavePositions[i3 + 2] = z;
        baseXZ.push({ x, z, ix, iz });

        const blend = (ix / cols + iz / rows) * 0.5;
        const c =
          blend > 0.66
            ? colGold
            : blend > 0.34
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
        size: isMobile ? 0.17 : 0.16,
        map: glowTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const wavePoints = new THREE.Points(waveGeo, waveMat);
    worldGroup.add(wavePoints);

    // 2. Sweeping Luminous Orbital Rings
    const orbitRing1 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(6.4, 0.022, 12, 128)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.24
        })
      )
    );
    orbitRing1.position.set(0, 0.6, -5.5);
    orbitRing1.rotation.set(Math.PI * 0.38, Math.PI * 0.12, 0);
    worldGroup.add(orbitRing1);

    const orbitRing2 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(8.2, 0.018, 12, 140)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xe0a648,
          transparent: true,
          opacity: 0.2
        })
      )
    );
    orbitRing2.position.set(0, 0.4, -6.2);
    orbitRing2.rotation.set(-Math.PI * 0.34, -Math.PI * 0.18, 0);
    worldGroup.add(orbitRing2);

    // 3. Ambient Depth Starfield
    const starCount = isMobile ? 200 : 380;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      starPos[i3] = (Math.random() - 0.5) * 34;
      starPos[i3 + 1] = (Math.random() - 0.5) * 22 + 2;
      starPos[i3 + 2] = (Math.random() - 0.5) * 20 - 4;
      const c = Math.random() < 0.35 ? colGold : colCyan;
      starCol[i3] = c.r;
      starCol[i3 + 1] = c.g;
      starCol[i3 + 2] = c.b;
    }
    const starGeo = trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.12,
        map: glowTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const stars = new THREE.Points(starGeo, starMat);
    worldGroup.add(stars);

    // 4. Floating Architectural Polyhedra
    const prisms = [];
    const prismSpecs = [
      { geo: new THREE.IcosahedronGeometry(1.15, 0), pos: [-6.6, 2.5, -3.5], color: 0x38bdf8, speed: 0.36 },
      { geo: new THREE.OctahedronGeometry(0.95, 0), pos: [6.8, 1.9, -4.0], color: 0xfbbf24, speed: 0.44 },
      { geo: new THREE.IcosahedronGeometry(0.82, 0), pos: [-5.1, -2.0, -2.6], color: 0xfbbf24, speed: 0.38 },
      { geo: new THREE.OctahedronGeometry(1.25, 0), pos: [5.7, -2.3, -4.8], color: 0x38bdf8, speed: 0.31 },
      { geo: new THREE.TetrahedronGeometry(0.78, 0), pos: [0.4, 3.9, -6.4], color: 0x7dd3fc, speed: 0.48 },
      { geo: new THREE.OctahedronGeometry(0.65, 0), pos: [-2.2, 3.2, -5.0], color: 0xe0a648, speed: 0.42 }
    ];

    const solidMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0b2a47,
        metalness: 0.78,
        roughness: 0.16,
        transparent: true,
        opacity: 0.68,
        flatShading: true
      })
    );

    prismSpecs.forEach((spec, i) => {
      const geo = trackGeo(spec.geo);
      const edgeGeo = trackGeo(new THREE.EdgesGeometry(geo));
      const edgeMat = trackMat(
        new THREE.LineBasicMaterial({ color: spec.color, transparent: true, opacity: 0.82 })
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
        phase: i * 1.25
      });
    });

    // Pointer & Scroll Interaction State
    let pointerX = 0;
    let pointerY = 0;
    let smoothPtrX = 0;
    let smoothPtrY = 0;
    let pointerPulse = 0;
    let scrollFactor = 0;
    let scrollVel = 0;
    let lastScrollY = window.scrollY;

    const updateTouchOrPointer = (clientX, clientY) => {
      if (document.body.dataset.modalOpen === 'true') return;
      pointerX = (clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerY = (clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      pointerPulse = 1;
    };

    const onPointerMove = (e) => {
      updateTouchOrPointer(e.clientX, e.clientY);
    };

    const onTouchMove = (e) => {
      const touch = e.touches?.[0];
      if (touch) {
        updateTouchOrPointer(touch.clientX, touch.clientY);
      }
    };

    let cachedMaxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const refreshMaxScroll = () => {
      cachedMaxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    };
    window.addEventListener('resize', refreshMaxScroll, { passive: true });
    const onScroll = () => {
      if (document.body.dataset.modalOpen === 'true') return;
      const y = window.scrollY;
      scrollVel = THREE.MathUtils.clamp((y - lastScrollY) * 0.005, -0.45, 0.45);
      lastScrollY = y;
      const liveMax = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      cachedMaxScroll = liveMax;
      scrollFactor = THREE.MathUtils.clamp(y / cachedMaxScroll, 0, 1);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onTouchMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      refreshMaxScroll();
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      const mobileNow = w < 768;
      camera.fov = mobileNow ? 55 : 46;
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

    let elapsedTime = 0;
    let lastTimestamp = performance.now();
    let frameId = 0;
    let inView = true;
    let modalOpen = document.body.dataset.modalOpen === 'true';
    let isDisposed = false;

    const canRun = () => !isDisposed && inView && !document.hidden && !modalOpen;

    const stopLoop = () => {
      if (frameId !== 0) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const startLoop = () => {
      if (!canRun() || frameId !== 0) return;
      lastTimestamp = performance.now();
      frameId = requestAnimationFrame(animate);
    };

    const visObserver = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            inView = entries[0]?.isIntersecting ?? true;
            if (canRun()) {
              startLoop();
            } else {
              stopLoop();
            }
          },
          { threshold: 0.01 }
        )
      : null;
    if (visObserver) visObserver.observe(container);

    const onVisibilityChange = () => {
      if (canRun()) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const modalObserver = typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          modalOpen = document.body.dataset.modalOpen === 'true';
          if (canRun()) {
            startLoop();
          } else {
            stopLoop();
          }
        })
      : null;
    if (modalObserver) {
      modalObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ['data-modal-open']
      });
    }

    function animate(now = performance.now()) {
      if (!canRun()) {
        frameId = 0;
        lastTimestamp = now;
        return;
      }

      const route = routeRef.current;
      const dt = Math.min((now - lastTimestamp) / 1000, 0.1);
      lastTimestamp = now;

      if (!reducedMotion) {
        elapsedTime += dt;
      }
      const t = elapsedTime;

      const ptrLerp = 1 - Math.exp(-8.5 * dt);
      const scrollLerp = 1 - Math.exp(-6.5 * dt);
      const groupLerp = 1 - Math.exp(-5.5 * dt);
      const camLerp = 1 - Math.exp(-5.2 * dt);

      scrollVel = THREE.MathUtils.lerp(scrollVel, 0, scrollLerp);
      smoothPtrX = THREE.MathUtils.lerp(smoothPtrX, pointerX, ptrLerp);
      smoothPtrY = THREE.MathUtils.lerp(smoothPtrY, pointerY, ptrLerp);
      pointerPulse = THREE.MathUtils.lerp(pointerPulse, 0.45, 1 - Math.exp(-2.2 * dt));

      // Route-responsive camera & dual-tone light transitions
      let routeTiltY = 0;
      let routeCamZ = window.innerWidth < 768 ? 15.2 : 13.2;
      if (route.startsWith('/services')) {
        routeTiltY = 0.26;
        routeCamZ -= 0.9;
        goldLight.intensity = THREE.MathUtils.lerp(goldLight.intensity, 72, 0.05);
        cyanLight.intensity = THREE.MathUtils.lerp(cyanLight.intensity, 52, 0.05);
      } else if (route.startsWith('/internships')) {
        routeTiltY = -0.26;
        routeCamZ -= 0.7;
        goldLight.intensity = THREE.MathUtils.lerp(goldLight.intensity, 46, 0.05);
        cyanLight.intensity = THREE.MathUtils.lerp(cyanLight.intensity, 76, 0.05);
      } else if (route.startsWith('/mous') || route.startsWith('/grievance')) {
        routeTiltY = 0.14;
        routeCamZ -= 0.5;
        goldLight.intensity = THREE.MathUtils.lerp(goldLight.intensity, 64, 0.05);
        cyanLight.intensity = THREE.MathUtils.lerp(cyanLight.intensity, 64, 0.05);
      } else if (route.startsWith('/login') || route.startsWith('/register')) {
        routeTiltY = -0.14;
        routeCamZ -= 0.6;
        goldLight.intensity = THREE.MathUtils.lerp(goldLight.intensity, 60, 0.05);
        cyanLight.intensity = THREE.MathUtils.lerp(cyanLight.intensity, 70, 0.05);
      } else if (route.startsWith('/student') || route.startsWith('/evaluator') || route.startsWith('/admin')) {
        routeTiltY = 0.08;
        routeCamZ += 0.35;
        goldLight.intensity = THREE.MathUtils.lerp(goldLight.intensity, 52, 0.05);
        cyanLight.intensity = THREE.MathUtils.lerp(cyanLight.intensity, 66, 0.05);
      } else {
        goldLight.intensity = THREE.MathUtils.lerp(goldLight.intensity, 56, 0.05);
        cyanLight.intensity = THREE.MathUtils.lerp(cyanLight.intensity, 68, 0.05);
      }

      // Interactive pointer-reactive wave + harmonic ripple
      // Precompute 1D trig tables (48 + 28 = 76 calls vs 2,688 calls/frame — mathematically identical)
      if (!reducedMotion) {
        const posAttr = waveGeo.attributes.position;
        const arr = posAttr.array;
        const phaseX = t * 1.25;
        const phaseZ = t * 1.0;
        for (let ix = 0; ix < cols; ix++) sinX[ix] = Math.sin(ix * 0.26 + phaseX) * 0.45;
        for (let iz = 0; iz < rows; iz++) cosZ[iz] = Math.cos(iz * 0.32 + phaseZ) * 0.38;

        const hasRipple = pointerPulse >= 0.005;
        const cursorWorldX = smoothPtrX * 10.5;
        const cursorWorldZ = smoothPtrY * 6.5 - 2.4;
        const rippleScale = 0.72 * pointerPulse;
        const ripplePhase = t * 4.2;

        for (let i = 0; i < baseXZ.length; i++) {
          const { x, z, ix, iz } = baseXZ[i];
          let cursorRipple = 0;
          if (hasRipple) {
            const dx = x - cursorWorldX;
            const dz = z - cursorWorldZ;
            const dist = Math.sqrt(dx * dx + dz * dz);
            cursorRipple = Math.exp(-dist * 0.28) * Math.sin(dist * 1.4 - ripplePhase) * rippleScale;
          }
          arr[i * 3 + 1] = -2.35 + sinX[ix] + cosZ[iz] + cursorRipple;
        }
        posAttr.needsUpdate = true;
      }

      // Smooth responsive parallax & scroll motion
      const targetGroupRotY = routeTiltY + smoothPtrX * 0.16 + scrollFactor * 0.42;
      const targetGroupRotX = smoothPtrY * 0.09 + scrollVel * 0.38 - scrollFactor * 0.14;

      worldGroup.rotation.y = THREE.MathUtils.lerp(worldGroup.rotation.y, targetGroupRotY, groupLerp);
      worldGroup.rotation.x = THREE.MathUtils.lerp(worldGroup.rotation.x, targetGroupRotX, groupLerp);

      // Orbital ring motion
      orbitRing1.rotation.z = t * 0.14;
      orbitRing1.rotation.y = Math.PI * 0.12 + smoothPtrX * 0.25;
      orbitRing2.rotation.z = -t * 0.1;
      orbitRing2.rotation.x = -Math.PI * 0.34 + smoothPtrY * 0.18;

      // Floating polyhedra
      prisms.forEach((p) => {
        p.group.rotation.x = t * p.speed + p.phase;
        p.group.rotation.y = t * p.speed * 1.2 + scrollFactor * 2.2;
        p.group.position.y =
          p.baseY + Math.sin(t * 0.85 + p.phase) * 0.5 - scrollFactor * 1.5 - smoothPtrY * 0.4;
        p.group.position.x = p.baseX + smoothPtrX * 0.55;
      });

      stars.rotation.y = t * 0.018 + smoothPtrX * 0.04;
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, smoothPtrX * 0.72, camLerp);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 0.55 - smoothPtrY * 0.42, camLerp);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, routeCamZ, camLerp);
      camera.lookAt(0, -0.25, -2.2);

      renderer.render(scene, camera);

      if (canRun()) {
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
      if (visObserver) visObserver.disconnect();
      if (modalObserver) modalObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerMove);
      window.removeEventListener('touchstart', onTouchMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('resize', refreshMaxScroll);
      window.removeEventListener('scroll', onScroll);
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
