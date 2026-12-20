import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowRight, Sparkles } from 'lucide-react';
import { createOrbTexture, createSculptedFoxCore } from './digifoxMeshBuilder';
import { isSoftwareWebGL } from '../../utils/webglCapability';

const SPIN_DURATION_MS = 950;
const DOCK_DURATION_MS = 700;
const HANDOFF_FADE_MS = 260;
const REDUCED_DURATION_MS = 450;
const INTRO_REVOLUTIONS = 1; // Crisp full 360 intro spin before launch

if (typeof window !== 'undefined') {
  window.__DIGIFOX_INTRO_ACTIVE__ = true;
}

function signalHeroFoxDocked() {
  if (typeof window !== 'undefined') {
    window.__DIGIFOX_INTRO_ACTIVE__ = false;
    window.dispatchEvent(new CustomEvent('digifox-intro-docked'));
  }
}

function easeOutExpo(x) {
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeInOutSine(x) {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Computes exact Three.js world-space coordinates and scale so the intro Fox
 * flies across the viewport and docks 1-to-1 into `#hero-digifox-stage` on the
 * Home page before handing off cleanly to the interactive hero Fox.
 */
function computeHeroDockTarget(camera, camZ) {
  const heroEl = document.getElementById('hero-digifox-stage');
  if (!heroEl) return null;

  const rect = heroEl.getBoundingClientRect();
  const vw = window.innerWidth || 1024;
  const vh = Math.max(window.innerHeight || 768, 1);

  if (rect.width < 40 || rect.height < 40 || rect.bottom <= 0 || rect.top >= vh) {
    return null;
  }

  const worldHeight = 2 * camZ * Math.tan((camera.fov * Math.PI) / 360);
  const worldWidth = worldHeight * camera.aspect;

  const targetScreenX = rect.left + rect.width * 0.5;
  const targetScreenY = rect.top + rect.height * 0.52;

  const dxNorm = (targetScreenX - vw * 0.5) / vw;
  const dyNorm = -(targetScreenY - vh * 0.5) / vh;

  // Match Digifox3DStage framing (camera z=7.4, fov=42deg)
  const heroWorldHeight = 2 * 7.4 * Math.tan((21 * Math.PI) / 180);
  const dockScale = (rect.height / vh) * (worldHeight / heroWorldHeight);

  return {
    x: dxNorm * worldWidth,
    y: dyNorm * worldHeight,
    scale: dockScale
  };
}

/**
 * Full-viewport 3D DigiFox opening intro:
 * 1) Solid opaque midnight studio with smooth 360-degree showcase rotation.
 * 2) Sweeping 3D curved corkscrew flight with a luminous cyan/gold comet trail
 *    as the dark veil wipes open into the live Home page.
 * 3) Shockwave dock pulse directly onto `#hero-digifox-stage`, handing off cleanly
 *    into the interactive hero DigiFox with zero double-render.
 */
const FoxIntroOverlay = ({ onRevealStart, onComplete }) => {
  const [mounted, setMounted] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [docking, setDocking] = useState(false);
  const [canvasOpacity, setCanvasOpacity] = useState(1);
  const [webglReady, setWebglReady] = useState(true);

  const stageRef = useRef(null);
  const barFillRef = useRef(null);
  const phaseLabelRef = useRef(null);
  const flareRef = useRef(null);

  useLayoutEffect(() => {
    document.documentElement.classList.remove('dfx-js-boot');
    const prebootEl = document.getElementById('dfx-preboot-studio');
    if (prebootEl && prebootEl.parentNode) {
      prebootEl.parentNode.removeChild(prebootEl);
    }
    if (window.__dfxBootTimer) {
      clearTimeout(window.__dfxBootTimer);
      window.__dfxBootTimer = null;
    }
  }, []);

  const exitingRef = useRef(false);
  const revealTriggeredRef = useRef(false);
  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  onRevealStartRef.current = onRevealStart;
  onCompleteRef.current = onComplete;

  const triggerReveal = useCallback(() => {
    if (revealTriggeredRef.current) return;
    revealTriggeredRef.current = true;
    if (onRevealStartRef.current) onRevealStartRef.current();
  }, []);

  const finishImmediately = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    triggerReveal();
    signalHeroFoxDocked();
    setExiting(true);
    setCanvasOpacity(0);
    setTimeout(() => {
      setMounted(false);
      if (onCompleteRef.current) onCompleteRef.current();
    }, 460);
  }, [triggerReveal]);

  useEffect(() => {
    if (!mounted) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') finishImmediately();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mounted, finishImmediately]);

  useEffect(() => {
    if (!mounted) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      const timer = setTimeout(finishImmediately, REDUCED_DURATION_MS);
      return () => clearTimeout(timer);
    }

    const container = stageRef.current;
    if (!container) return undefined;

    const watchdog = setTimeout(
      finishImmediately,
      SPIN_DURATION_MS + DOCK_DURATION_MS + HANDOFF_FADE_MS + 1100
    );

    const getSize = () => ({
      w: container.clientWidth || window.innerWidth || 1024,
      h: Math.max(container.clientHeight || window.innerHeight || 768, 1)
    });

    const { w: initW, h: initH } = getSize();
    const isMobileViewport = initW < 768;

    if (isSoftwareWebGL()) {
      setWebglReady(false);
      const fallbackTimer = setTimeout(finishImmediately, SPIN_DURATION_MS);
      return () => {
        clearTimeout(watchdog);
        clearTimeout(fallbackTimer);
      };
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobileViewport,
        alpha: true,
        powerPreference: isMobileViewport ? 'default' : 'high-performance',
        stencil: false
      });
    } catch {
      setWebglReady(false);
      const fallbackTimer = setTimeout(finishImmediately, SPIN_DURATION_MS);
      return () => {
        clearTimeout(watchdog);
        clearTimeout(fallbackTimer);
      };
    }

    let isDisposed = false;
    let dockTargetDirty = false;
    let hiddenAt = null;
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(initW, initH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.domElement.style.background = 'transparent';
    renderer.domElement.style.willChange = 'transform';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, initW / initH, 0.1, 100);

    let targetCamZ = 7.6;
    const syncCameraFraming = () => {
      const { w, h } = getSize();
      const aspect = w / h;
      const portraitBoost = aspect < 1.05 ? 1.08 / Math.max(aspect, 0.48) : 1;
      targetCamZ = 7.6 * portraitBoost;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 768 ? 1.35 : 1.5));
      renderer.setSize(w, h);
      dockTargetDirty = true;
    };
    syncCameraFraming();
    camera.position.set(0, 0, targetCamZ + 2.0);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xdbeafe, 0.95));

    const cyanKey = new THREE.PointLight(0x38bdf8, 68, 28, 1.3);
    cyanKey.position.set(4.5, 3.8, 5.6);
    scene.add(cyanKey);

    const goldRim = new THREE.PointLight(0xf0b24d, 60, 28, 1.3);
    goldRim.position.set(-4.6, -2.2, 4.8);
    scene.add(goldRim);

    const topDir = new THREE.DirectionalLight(0xffffff, 1.78);
    topDir.position.set(0.4, 6.8, 5.6);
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

    const startPosY = 0.44;
    const introBaseScale = 0.96;

    const rootGroup = new THREE.Group();
    rootGroup.position.set(0, startPosY, 0);
    scene.add(rootGroup);

    const { foxGroup, cyanGlowMat, cyberEdgeMat } = createSculptedFoxCore(trackGeo, trackMat);
    rootGroup.add(foxGroup);

    const ringTubeSegs = isMobileViewport ? 64 : 96;
    const ringRadSegs = isMobileViewport ? 8 : 10;
    const shockSegs = isMobileViewport ? 32 : 48;

    // Gyroscopic rings matching Digifox3DStage for exact visual continuity
    const outerRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.08, 0.02, ringRadSegs, ringTubeSegs)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.76 }))
    );
    outerRing.rotation.set(Math.PI * 0.36, Math.PI * 0.15, 0);
    rootGroup.add(outerRing);

    const goldRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.5, 0.018, ringRadSegs, ringTubeSegs)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xe0a648, transparent: true, opacity: 0.68 }))
    );
    goldRing.rotation.set(-Math.PI * 0.34, -Math.PI * 0.24, 0);
    rootGroup.add(goldRing);

    // Launch shockwave ring at center
    const pulseRingMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xf0b24d, transparent: true, opacity: 0 })
    );
    const pulseRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.5, 1.68, shockSegs)),
      pulseRingMat
    );
    pulseRing.position.set(0, startPosY, 0.3);
    scene.add(pulseRing);

    // Docking arrival shockwave ring on the Hero pedestal
    const dockRingMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 })
    );
    const dockRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.95, 1.12, shockSegs)),
      dockRingMat
    );
    scene.add(dockRing);

    const satellites = [];
    const satGeo = trackGeo(new THREE.OctahedronGeometry(0.125, 0));
    const satCyanMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.5,
        metalness: 0.3,
        roughness: 0.2
      })
    );
    const satGoldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0a648,
        emissive: 0xb45309,
        emissiveIntensity: 0.62,
        metalness: 0.7,
        roughness: 0.22
      })
    );
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(satGeo, i % 2 === 0 ? satCyanMat : satGoldMat);
      rootGroup.add(m);
      satellites.push({
        mesh: m,
        radius: 2.1 + (i % 2) * 0.42,
        phase: (i * Math.PI) / 2,
        tilt: (i % 2 === 0 ? 1 : -1) * 0.55
      });
    }

    // Background stardust field
    const pCount = isMobileViewport ? 110 : 190;
    const pPos = new Float32Array(pCount * 3);
    const pCol = new Float32Array(pCount * 3);
    const cCyan = new THREE.Color(0x38bdf8);
    const cGold = new THREE.Color(0xf0b24d);
    const cIce = new THREE.Color(0xe0f2fe);
    for (let i = 0; i < pCount; i++) {
      const angle = (i / pCount) * Math.PI * 6;
      const dist = 2.0 + Math.random() * 6.5;
      pPos[i * 3] = Math.cos(angle) * dist;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 7.8;
      pPos[i * 3 + 2] = Math.sin(angle) * dist - 1.2;
      const c = i % 4 === 0 ? cGold : i % 5 === 0 ? cIce : cCyan;
      pCol[i * 3] = c.r;
      pCol[i * 3 + 1] = c.g;
      pCol[i * 3 + 2] = c.b;
    }
    const pGeo = trackGeo(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const particlesMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.12,
        map: orbTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const particles = new THREE.Points(pGeo, particlesMat);
    scene.add(particles);

    // Luminous comet trail particles streaking behind Fox during flight to Hero
    const trailCount = 54;
    const trailPos = new Float32Array(trailCount * 3);
    const trailCol = new Float32Array(trailCount * 3);
    for (let i = 0; i < trailCount; i++) {
      trailPos[i * 3] = 0;
      trailPos[i * 3 + 1] = startPosY;
      trailPos[i * 3 + 2] = 0;
      const mix = i % 2 === 0 ? cCyan : cGold;
      const fade = 1 - i / trailCount;
      trailCol[i * 3] = mix.r * fade;
      trailCol[i * 3 + 1] = mix.g * fade;
      trailCol[i * 3 + 2] = mix.b * fade;
    }
    const trailGeo = trackGeo(new THREE.BufferGeometry());
    const trailAttr = new THREE.BufferAttribute(trailPos, 3);
    trailGeo.setAttribute('position', trailAttr);
    trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
    const trailMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.24,
        map: orbTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const trailPoints = new THREE.Points(trailGeo, trailMat);
    scene.add(trailPoints);

    try {
      renderer.compile(scene, camera);
    } catch {}

    const resizeObserver = new ResizeObserver(syncCameraFraming);
    resizeObserver.observe(container);

    const handleVisibilityChange = () => {
      if (isDisposed || exitingRef.current) return;
      if (document.hidden) {
        hiddenAt = performance.now();
        if (frameId) {
          cancelAnimationFrame(frameId);
          frameId = 0;
        }
      } else {
        if (hiddenAt !== null && firstFrameTime !== null) {
          firstFrameTime += performance.now() - hiddenAt;
        }
        hiddenAt = null;
        if (!frameId) {
          frameId = requestAnimationFrame(animate);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let frameId = 0;
    let firstFrameTime = null;
    let stageMark = 0;
    let dockStarted = false;
    let dockTarget = null;
    let dockSignaled = false;
    let handoffStarted = false;

    const animate = (now) => {
      if (firstFrameTime === null) firstFrameTime = now;
      const elapsed = now - firstFrameTime;

      if (isDisposed || document.hidden || exitingRef.current) {
        frameId = 0;
        return;
      }

      if (phaseLabelRef.current) {
        if (elapsed > SPIN_DURATION_MS - 260 && stageMark < 2) {
          stageMark = 2;
          phaseLabelRef.current.textContent = 'LOCKED • LAUNCHING TO PORTAL';
        } else if (elapsed > 380 && stageMark < 1) {
          stageMark = 1;
          phaseLabelRef.current.textContent = 'CALIBRATING 3D CORE';
        }
      }

      // Phase 1: Showcase 360-degree intro spin
      if (elapsed < SPIN_DURATION_MS) {
        const camEase = easeOutExpo(Math.min(elapsed / 700, 1));
        camera.position.z = targetCamZ + 2.0 - camEase * 2.0;

        const emerge = easeOutExpo(Math.min(elapsed / 520, 1));
        rootGroup.position.set(0, startPosY, 0);
        rootGroup.scale.setScalar(0.54 + emerge * (introBaseScale - 0.54));

        const spinProgress = Math.min(elapsed / SPIN_DURATION_MS, 1);
        const easedSpin = easeInOutSine(spinProgress);
        foxGroup.rotation.y = easedSpin * (Math.PI * 2 * INTRO_REVOLUTIONS);
        foxGroup.rotation.x = Math.sin(easedSpin * Math.PI * 2) * 0.16;
        foxGroup.rotation.z = Math.sin(easedSpin * Math.PI) * 0.07;

        const ignition = easeOutExpo(Math.min(elapsed / 550, 1));
        cyanGlowMat.emissiveIntensity = 0.45 + ignition * 1.55;
        cyberEdgeMat.opacity = 0.45 + ignition * 0.48;

        cyanKey.position.x = Math.cos(easedSpin * Math.PI * 2) * 4.8;
        cyanKey.position.z = 4.2 + Math.sin(easedSpin * Math.PI * 2) * 2.4;
        goldRim.position.x = -Math.cos(easedSpin * Math.PI * 2) * 4.8;

        outerRing.rotation.z = easedSpin * Math.PI * 2.2;
        goldRing.rotation.z = -easedSpin * Math.PI * 1.7;
        particles.rotation.y = easedSpin * Math.PI * 0.9;

        satellites.forEach((sat) => {
          const a = sat.phase + easedSpin * Math.PI * 2.6;
          sat.mesh.position.set(
            Math.cos(a) * sat.radius,
            Math.sin(a * 1.15) * sat.tilt * 1.1,
            Math.sin(a) * sat.radius
          );
          sat.mesh.rotation.x += 0.04;
          sat.mesh.rotation.y += 0.05;
        });

        if (barFillRef.current) {
          barFillRef.current.style.transform = `scaleX(${Math.min((elapsed / SPIN_DURATION_MS) * 1.02, 1)})`;
        }
      } else {
        // Phase 2: Curved corkscrew flight with comet trail & radial portal reveal into Hero Fox
        if (!dockStarted) {
          dockStarted = true;
          camera.position.z = targetCamZ;
          triggerReveal();
          dockTarget = computeHeroDockTarget(camera, targetCamZ);
          if (!dockTarget) {
            finishImmediately();
            renderer.render(scene, camera);
            frameId = requestAnimationFrame(animate);
            return;
          }
          // Snap trail origin cleanly to Fox launch point
          for (let i = 0; i < trailCount; i++) {
            trailPos[i * 3] = 0;
            trailPos[i * 3 + 1] = startPosY;
            trailPos[i * 3 + 2] = 0;
          }
          trailAttr.needsUpdate = true;
          setDocking(true);
        }

        const flyElapsed = elapsed - SPIN_DURATION_MS;
        const flyT = Math.min(flyElapsed / DOCK_DURATION_MS, 1);
        const easedFly = easeInOutCubic(flyT);

        if (dockTargetDirty) {
          dockTarget = computeHeroDockTarget(camera, targetCamZ) || dockTarget;
          dockTargetDirty = false;
        }
        const liveTarget = dockTarget;

        // Sweeping curved arc: lifts gently & swoops forward toward camera before docking at z=0
        const arcLiftY = Math.sin(flyT * Math.PI) * 0.58;
        const swoopZ = Math.sin(flyT * Math.PI) * 1.15;

        const curX = liveTarget.x * easedFly;
        const curY = startPosY + (liveTarget.y - startPosY) * easedFly + arcLiftY;
        const curZ = swoopZ;

        rootGroup.position.set(curX, curY, curZ);
        rootGroup.scale.setScalar(
          introBaseScale + (liveTarget.scale - introBaseScale) * easedFly
        );

        // Full heroic 360-degree corkscrew spin during flight, landing cleanly front-facing (2π ≡ 0)
        foxGroup.rotation.y = easedFly * Math.PI * 2;
        foxGroup.rotation.x = Math.sin(flyT * Math.PI) * 0.14;
        foxGroup.rotation.z = -Math.sin(flyT * Math.PI) * 0.2;

        // Luminous comet ribbon following Fox flight curve
        for (let i = trailCount - 1; i > 0; i--) {
          trailPos[i * 3] += (trailPos[(i - 1) * 3] - trailPos[i * 3]) * 0.56;
          trailPos[i * 3 + 1] += (trailPos[(i - 1) * 3 + 1] - trailPos[i * 3 + 1]) * 0.56;
          trailPos[i * 3 + 2] += (trailPos[(i - 1) * 3 + 2] - trailPos[i * 3 + 2]) * 0.56;
        }
        trailPos[0] = curX;
        trailPos[1] = curY;
        trailPos[2] = curZ;
        trailAttr.needsUpdate = true;
        trailMat.opacity = Math.sin(flyT * Math.PI) * 0.92;

        // Launch burst ripple from center
        pulseRing.scale.setScalar(0.9 + easeOutExpo(flyT) * 2.5);
        pulseRingMat.opacity = Math.max(0, (1 - flyT * 1.45) * 0.7);
        if (flareRef.current) {
          flareRef.current.style.opacity = String(Math.max(0, (1 - flyT * 1.5) * 0.55));
          flareRef.current.style.transform = `translate(-50%, -50%) scale(${0.8 + flyT * 1.1})`;
        }

        // Docking lock ripple around Hero pedestal as Fox settles in
        if (flyT >= 0.72) {
          const lockT = Math.min((flyT - 0.72) / 0.28, 1);
          dockRing.position.set(liveTarget.x, liveTarget.y, 0.25);
          dockRing.scale.setScalar(0.55 + easeOutExpo(lockT) * 1.55);
          dockRingMat.opacity = Math.sin(lockT * Math.PI) * 0.85;
        }

        particlesMat.opacity = Math.max(0, 0.88 * (1 - flyT * 1.35));
        particles.rotation.y += 0.008;

        outerRing.rotation.z += 0.02;
        goldRing.rotation.z -= 0.016;
        satellites.forEach((sat) => {
          const a = sat.phase + (SPIN_DURATION_MS + flyElapsed) * 0.0008;
          sat.mesh.position.set(
            Math.cos(a) * sat.radius,
            Math.sin(a * 1.15) * sat.tilt * 1.1,
            Math.sin(a) * sat.radius
          );
          sat.mesh.rotation.x += 0.025;
          sat.mesh.rotation.y += 0.03;
        });

        // Reveal live interactive hero Fox right before cross-fade (minimal overlap)
        if (!dockSignaled && flyT >= 0.96) {
          dockSignaled = true;
          signalHeroFoxDocked();
        }

        if (flyT >= 1 && !handoffStarted) {
          handoffStarted = true;
          signalHeroFoxDocked();
          exitingRef.current = true;
          setCanvasOpacity(0);
          handoffTimer = setTimeout(() => {
            setMounted(false);
            if (onCompleteRef.current) onCompleteRef.current();
          }, HANDOFF_FADE_MS);
        }
      }

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    let handoffTimer = null;
    frameId = requestAnimationFrame(animate);

    return () => {
      isDisposed = true;
      clearTimeout(watchdog);
      if (handoffTimer) clearTimeout(handoffTimer);
      if (frameId) cancelAnimationFrame(frameId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resizeObserver.disconnect();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.forceContextLoss?.();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [mounted, triggerReveal, finishImmediately]);

  if (!mounted) return null;

  return (
    <div
      style={{
        transition: `opacity ${exiting ? 420 : 0}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        opacity: exiting ? 0 : 1,
        willChange: 'opacity'
      }}
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden select-none ${
        docking || exiting ? 'pointer-events-none' : ''
      }`}
      aria-label="DIGIFOX Neo Technologies Loading Intro"
    >
      {/* Solid Opaque Studio Backdrop — landing page prepares underneath in background */}
      <div
        style={{
          background:
            'radial-gradient(circle at 50% 42%, #0e3256 0%, #09223d 26%, #051629 54%, #030d19 78%, #020811 100%)',
          transition: 'opacity 520ms cubic-bezier(0.22, 1, 0.36, 1), transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
          opacity: docking || exiting ? 0 : 1,
          transform: docking || exiting ? 'scale(1.1)' : 'scale(1)',
          willChange: 'opacity, transform'
        }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Lightweight Pulse Flare Ring */}
      <div
        ref={flareRef}
        style={{
          opacity: 0,
          transform: 'translate(-50%, -50%) scale(0.75)',
          willChange: 'transform, opacity',
          background:
            'radial-gradient(circle, rgba(240,178,77,0.28) 0%, rgba(56,189,248,0.16) 45%, transparent 72%)'
        }}
        className="pointer-events-none absolute top-[42%] left-1/2 w-[560px] h-[560px] rounded-full"
      />

      {/* Skip Intro Action */}
      <button
        type="button"
        onClick={finishImmediately}
        style={{
          transition: 'opacity 220ms ease-out',
          opacity: docking || exiting ? 0 : 1
        }}
        className="absolute top-6 right-6 sm:top-8 sm:right-8 z-30 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.18] border border-white/15 text-xs font-semibold text-slate-200 hover:text-white transition shadow-lg"
      >
        <span>Skip Intro</span>
        <ArrowRight className="w-3.5 h-3.5 text-[#f0b24d]" />
      </button>

      {/* Full-Viewport Unclipped 3D Cyber-Fox Canvas (stays alive through hero handoff) */}
      {webglReady ? (
        <div
          ref={stageRef}
          style={{
            transition: `opacity ${HANDOFF_FADE_MS}ms ease-out`,
            opacity: canvasOpacity,
            willChange: 'opacity'
          }}
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
        />
      ) : (
        <div
          style={{
            transition: 'opacity 320ms ease-out',
            opacity: docking || exiting ? 0 : 1
          }}
          className="relative z-20 mb-8 flex items-center justify-center"
        >
          <div className="relative w-48 h-48 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-[#38bdf8]/60 animate-spin" />
            <div className="absolute inset-3 rounded-full border border-[#f0b24d]/70" />
            <img
              src="/digifox-icon-320.webp"
              width="144"
              height="144"
              decoding="async"
              alt="DIGIFOX Crest"
              className="w-36 h-36 rounded-full object-cover shadow-2xl border-2 border-[#f0b24d]/80"
            />
          </div>
        </div>
      )}

      {/* Wordmark Reveal anchored in lower third */}
      <div
        style={{
          transition: 'opacity 240ms ease-out, transform 280ms ease-out',
          opacity: docking || exiting ? 0 : 1,
          transform: docking || exiting ? 'translateY(14px) scale(0.97)' : 'translateY(0) scale(1)',
          willChange: 'opacity, transform'
        }}
        className={`relative z-20 text-center px-6 max-w-lg w-full ${
          webglReady ? 'mt-auto pb-12 sm:pb-16' : ''
        }`}
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.06] border border-[#f0b24d]/30 text-[10px] font-bold uppercase tracking-[0.24em] text-[#f0b24d] mb-3">
          <Sparkles className="w-3 h-3 text-[#38bdf8]" />
          <span ref={phaseLabelRef}>INITIALIZING 3D CORE</span>
        </div>

        <div className="text-2xl sm:text-3xl font-black tracking-[0.2em] text-white uppercase drop-shadow-[0_2px_16px_rgba(56,189,248,0.28)]">
          DIGIFOX <span className="text-[#f0b24d]">NEO</span>
        </div>

        <p className="mt-2 text-xs sm:text-sm text-slate-300 tracking-wide">
          Enterprise Technology Solutions &bull; Engineering Training Centre
        </p>

        <div className="mt-5 mx-auto w-56 sm:w-64 h-[3px] rounded-full bg-white/10 overflow-hidden">
          <div
            ref={barFillRef}
            style={{ transform: 'scaleX(0)', transformOrigin: 'left center', willChange: 'transform' }}
            className="h-full w-full bg-gradient-to-r from-[#38bdf8] via-[#f0b24d] to-[#38bdf8]"
          />
        </div>
      </div>
    </div>
  );
};

export default FoxIntroOverlay;
