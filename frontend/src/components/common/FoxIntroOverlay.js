import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowRight, Sparkles } from 'lucide-react';
import { createOrbTexture, createSculptedFoxCore } from './digifoxMeshBuilder';

const EMERGE_DURATION_MS = 1050;
const LASER_DURATION_MS = 260;
const SPLIT_DURATION_MS = 640;
const REDUCED_DURATION_MS = 220;
const SESSION_KEY = 'digifox_intro_seen';

if (typeof window !== 'undefined') {
  try {
    window.__DIGIFOX_INTRO_ACTIVE__ = window.sessionStorage.getItem(SESSION_KEY) !== '1';
  } catch {
    window.__DIGIFOX_INTRO_ACTIVE__ = true;
  }
}

function markIntroSeen() {
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {}
  }
}

function signalHeroReveal() {
  if (typeof window !== 'undefined') {
    window.__DIGIFOX_INTRO_ACTIVE__ = false;
    window.dispatchEvent(new CustomEvent('digifox-intro-revealed'));
    window.dispatchEvent(new CustomEvent('digifox-intro-docked'));
  }
}

function easeOutExpo(x) {
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeOutQuart(x) {
  return 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 4);
}

/**
 * 1.85s Cinematic Split-Reveal Preloader:
 * 1) DIGIFOX 3D core emerges from darkness with smooth rotation, accelerating
 *    orbital rings, controlled cyan-orange energy trails, and animated loading bar.
 * 2) Sharp diagonal energy slice splits the screen into opposing depth-shifted
 *    halves to reveal the live landing page with staggered navbar/hero animations.
 * Runs once per browser session and respects prefers-reduced-motion.
 */
const FoxIntroOverlay = ({ onRevealStart, onComplete }) => {
  const [mounted, setMounted] = useState(true);
  const [splitting, setSplitting] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [webglReady, setWebglReady] = useState(true);

  const stageRef = useRef(null);
  const barFillRef = useRef(null);
  const barGlowRef = useRef(null);
  const phaseLabelRef = useRef(null);
  const slashRef = useRef(null);

  const completedRef = useRef(false);
  const revealTriggeredRef = useRef(false);
  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  onRevealStartRef.current = onRevealStart;
  onCompleteRef.current = onComplete;

  const triggerReveal = useCallback(() => {
    if (revealTriggeredRef.current) return;
    revealTriggeredRef.current = true;
    markIntroSeen();
    signalHeroReveal();
    if (onRevealStartRef.current) onRevealStartRef.current();
  }, []);

  const finishImmediately = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    triggerReveal();
    setSplitting(true);
    setExiting(true);
    setTimeout(() => {
      setMounted(false);
      if (onCompleteRef.current) onCompleteRef.current();
    }, 320);
  }, [triggerReveal]);

  useEffect(() => {
    if (!mounted) return undefined;
    markIntroSeen();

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
      EMERGE_DURATION_MS + LASER_DURATION_MS + SPLIT_DURATION_MS + 650
    );

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        stencil: false
      });
    } catch {
      setWebglReady(false);
      const t1 = setTimeout(() => {
        triggerReveal();
        setSplitting(true);
      }, EMERGE_DURATION_MS + LASER_DURATION_MS);
      const t2 = setTimeout(
        finishImmediately,
        EMERGE_DURATION_MS + LASER_DURATION_MS + SPLIT_DURATION_MS
      );
      return () => {
        clearTimeout(watchdog);
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }

    const getSize = () => ({
      w: container.clientWidth || window.innerWidth || 1024,
      h: Math.max(container.clientHeight || window.innerHeight || 768, 1)
    });

    const { w: initW, h: initH } = getSize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(initW, initH);
    renderer.localClippingEnabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.domElement.style.background = 'transparent';
    renderer.domElement.style.willChange = 'transform, opacity, filter';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, initW / initH, 0.1, 100);

    let targetCamZ = 7.4;
    const syncCameraFraming = () => {
      const { w, h } = getSize();
      const aspect = w / h;
      const portraitBoost = aspect < 1.05 ? 1.08 / Math.max(aspect, 0.5) : 1;
      targetCamZ = 7.4 * portraitBoost;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    syncCameraFraming();
    camera.position.set(0, 0, targetCamZ + 2.4);
    camera.lookAt(0, 0, 0);

    // Restrained GPU-accelerated studio lighting emerging from darkness
    const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.08);
    scene.add(ambientLight);

    const cyanKey = new THREE.PointLight(0x38bdf8, 0, 26, 1.35);
    cyanKey.position.set(4.4, 3.6, 5.4);
    scene.add(cyanKey);

    const orangeRim = new THREE.PointLight(0xf97316, 0, 26, 1.35);
    orangeRim.position.set(-4.6, -2.4, 4.8);
    scene.add(orangeRim);

    const topDir = new THREE.DirectionalLight(0xffffff, 0.12);
    topDir.position.set(0.4, 6.4, 5.2);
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

    const startPosY = 0.36;
    const rootGroup = new THREE.Group();
    rootGroup.position.set(0, startPosY, -1.6);
    rootGroup.scale.setScalar(0.42);
    scene.add(rootGroup);

    const { foxGroup, cyanGlowMat, cyberEdgeMat } = createSculptedFoxCore(trackGeo, trackMat);
    cyanGlowMat.emissiveIntensity = 0.08;
    cyberEdgeMat.opacity = 0.12;
    rootGroup.add(foxGroup);

    // Second sculpted Fox core (hidden until the diagonal slice, then clipped to opposing half)
    const halfBMaterials = [];
    const trackHalfBMat = (m) => {
      materials.push(m);
      halfBMaterials.push(m);
      return m;
    };
    const {
      foxGroup: foxHalfB,
      cyanGlowMat: cyanGlowMatB,
      cyberEdgeMat: cyberEdgeMatB
    } = createSculptedFoxCore(trackGeo, trackHalfBMat);
    foxHalfB.visible = false;
    rootGroup.add(foxHalfB);

    // Collect Half-A materials so both halves can receive opposing world-space clipping planes
    const halfAMaterials = [];
    foxGroup.traverse((obj) => {
      if (obj.material) {
        obj.material.side = THREE.DoubleSide;
        if (!halfAMaterials.includes(obj.material)) halfAMaterials.push(obj.material);
      }
    });
    halfBMaterials.forEach((m) => {
      m.side = THREE.DoubleSide;
    });

    // Diagonal slice normal matching the top-right -> bottom-left screen diagonal
    const sliceNormalA = new THREE.Vector3(-0.78, 0.62, 0).normalize();
    const sliceNormalB = sliceNormalA.clone().negate();
    const clipPlaneA = new THREE.Plane(sliceNormalA, 0);
    const clipPlaneB = new THREE.Plane(sliceNormalB, 0);
    const worldCenterA = new THREE.Vector3();
    const worldCenterB = new THREE.Vector3();

    // 2-ring gyroscopic system (Cyan & Orange-Gold)
    const outerRingMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16 })
    );
    const outerRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.94, 0.022, 12, 108)),
      outerRingMat
    );
    outerRing.rotation.set(Math.PI * 0.36, Math.PI * 0.16, 0);
    rootGroup.add(outerRing);

    const orangeRingMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.14 })
    );
    const orangeRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.34, 0.02, 12, 108)),
      orangeRingMat
    );
    orangeRing.rotation.set(-Math.PI * 0.34, -Math.PI * 0.24, 0);
    rootGroup.add(orangeRing);

    // 3D WebGL Energy Laser Blade that sweeps diagonally through the Fox core
    const laserGroup = new THREE.Group();
    laserGroup.visible = false;
    const laserAngle = Math.atan2(0.62, 0.78); // Matches diagonal cut plane
    laserGroup.rotation.z = laserAngle;
    scene.add(laserGroup);

    const laserCoreMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    const laserCore = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(7.2, 0.045)),
      laserCoreMat
    );
    laserGroup.add(laserCore);

    const laserGlowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    const laserGlow = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(7.6, 0.26)),
      laserGlowMat
    );
    laserGroup.add(laserGlow);

    const laserOrangeMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    const laserOrange = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(7.8, 0.48)),
      laserOrangeMat
    );
    laserGroup.add(laserOrange);

    // Orbiting energy nodes
    const satellites = [];
    const satGeo = trackGeo(new THREE.OctahedronGeometry(0.115, 0));
    const satCyanMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.4,
        metalness: 0.3,
        roughness: 0.2
      })
    );
    const satOrangeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.2,
        metalness: 0.4,
        roughness: 0.2
      })
    );
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(satGeo, i % 2 === 0 ? satCyanMat : satOrangeMat);
      rootGroup.add(m);
      satellites.push({
        mesh: m,
        radius: 2.08 + (i % 2) * 0.4,
        phase: (i * Math.PI) / 2,
        tilt: (i % 2 === 0 ? 1 : -1) * 0.52
      });
    }

    // Controlled cyan-orange orbital energy trails
    const trailCount = 72;
    const trailPos = new Float32Array(trailCount * 3);
    const trailCol = new Float32Array(trailCount * 3);
    const cCyan = new THREE.Color(0x38bdf8);
    const cOrange = new THREE.Color(0xf97316);
    for (let i = 0; i < trailCount; i++) {
      const isCyanStream = i < trailCount / 2;
      const streamIdx = i % (trailCount / 2);
      const fade = 1 - streamIdx / (trailCount / 2);
      const baseColor = isCyanStream ? cCyan : cOrange;
      trailCol[i * 3] = baseColor.r * fade;
      trailCol[i * 3 + 1] = baseColor.g * fade;
      trailCol[i * 3 + 2] = baseColor.b * fade;
    }
    const trailGeo = trackGeo(new THREE.BufferGeometry());
    const trailPosAttr = new THREE.BufferAttribute(trailPos, 3);
    trailGeo.setAttribute('position', trailPosAttr);
    trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
    const trailMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.19,
        map: orbTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const trailPoints = new THREE.Points(trailGeo, trailMat);
    rootGroup.add(trailPoints);

    // Subtle deep-space dust
    const dustCount = 96;
    const dustPos = new Float32Array(dustCount * 3);
    const dustCol = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const a = (i / dustCount) * Math.PI * 6;
      const d = 2.4 + (i % 7) * 0.75;
      dustPos[i * 3] = Math.cos(a) * d;
      dustPos[i * 3 + 1] = ((i % 11) - 5) * 0.65;
      dustPos[i * 3 + 2] = Math.sin(a) * d - 1.5;
      const c = i % 3 === 0 ? cOrange : cCyan;
      dustCol[i * 3] = c.r;
      dustCol[i * 3 + 1] = c.g;
      dustCol[i * 3 + 2] = c.b;
    }
    const dustGeo = trackGeo(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
    const dustMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.09,
        map: orbTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const dustField = new THREE.Points(dustGeo, dustMat);
    scene.add(dustField);

    try {
      renderer.compile(scene, camera);
    } catch {}

    const resizeObserver = new ResizeObserver(syncCameraFraming);
    resizeObserver.observe(container);

    let frameId = 0;
    let firstFrameTime = null;
    let laserStarted = false;
    let splitStarted = false;
    let stageMark = 0;

    const animate = (now) => {
      if (firstFrameTime === null) firstFrameTime = now;
      const elapsed = now - firstFrameTime;

      if (completedRef.current) {
        renderer.render(scene, camera);
        return;
      }

      if (phaseLabelRef.current) {
        if (elapsed >= EMERGE_DURATION_MS + LASER_DURATION_MS && stageMark < 2) {
          stageMark = 2;
          phaseLabelRef.current.textContent = 'PORTAL READY';
        } else if (elapsed > 420 && stageMark < 1) {
          stageMark = 1;
          phaseLabelRef.current.textContent = 'CHARGING ORBITAL RINGS';
        }
      }

      if (elapsed < EMERGE_DURATION_MS) {
        const p = elapsed / EMERGE_DURATION_MS;
        const emerge = easeOutExpo(Math.min(p * 1.15, 1));
        const accel = Math.pow(p, 1.85);

        // Emerge from darkness
        camera.position.z = targetCamZ + 2.4 - emerge * 2.4;
        rootGroup.position.set(0, startPosY, -1.6 + emerge * 1.6);
        rootGroup.scale.setScalar(0.42 + emerge * 0.56);

        ambientLight.intensity = 0.08 + emerge * 0.68;
        cyanKey.intensity = emerge * 58;
        orangeRim.intensity = emerge * 52;
        topDir.intensity = 0.12 + emerge * 1.5;
        cyanGlowMat.emissiveIntensity = 0.08 + emerge * 2.05;
        cyberEdgeMat.opacity = 0.12 + emerge * 0.84;

        // Smooth continuous Fox rotation
        foxGroup.rotation.y = easeOutQuart(p) * Math.PI * 2;
        foxGroup.rotation.x = Math.sin(p * Math.PI * 2) * 0.11;
        foxGroup.rotation.z = Math.sin(p * Math.PI) * 0.04;

        // Smooth multi-axis gyroscopic orbital ring precession
        outerRingMat.opacity = 0.16 + emerge * 0.68;
        orangeRingMat.opacity = 0.14 + emerge * 0.64;
        outerRing.rotation.z = p * 1.6 + accel * Math.PI * 3.8;
        outerRing.rotation.x = Math.PI * 0.36 + Math.sin(p * Math.PI * 2) * 0.14;
        orangeRing.rotation.z = -(p * 1.3 + accel * Math.PI * 3.2);
        orangeRing.rotation.y = -Math.PI * 0.24 + Math.cos(p * Math.PI * 2) * 0.16;

        satellites.forEach((sat) => {
          const a = sat.phase + p * 2.2 + accel * Math.PI * 4.2;
          sat.mesh.position.set(
            Math.cos(a) * sat.radius,
            Math.sin(a * 1.2) * sat.tilt,
            Math.sin(a) * sat.radius
          );
          sat.mesh.rotation.x += 0.045 + accel * 0.07;
          sat.mesh.rotation.y += 0.055 + accel * 0.07;
        });

        // Controlled cyan-orange dual energy trails
        const halfTrail = trailCount / 2;
        const headAngle = p * 2.8 + accel * Math.PI * 4.8;
        for (let i = 0; i < halfTrail; i++) {
          const lag = i * 0.095;
          const a1 = headAngle - lag;
          const r1 = 1.94 + Math.sin(i * 0.25) * 0.05;
          trailPos[i * 3] = Math.cos(a1) * r1;
          trailPos[i * 3 + 1] = Math.sin(a1 * 1.15) * 0.45;
          trailPos[i * 3 + 2] = Math.sin(a1) * r1;

          const a2 = -headAngle + Math.PI + lag;
          const r2 = 2.34 + Math.cos(i * 0.25) * 0.05;
          const j = i + halfTrail;
          trailPos[j * 3] = Math.cos(a2) * r2;
          trailPos[j * 3 + 1] = -Math.sin(a2 * 1.15) * 0.52;
          trailPos[j * 3 + 2] = Math.sin(a2) * r2;
        }
        trailPosAttr.needsUpdate = true;
        dustField.rotation.y = p * 0.48;

        if (barFillRef.current) {
          barFillRef.current.style.transform = `scaleX(${Math.min(p * 0.92, 0.92)})`;
        }
        if (barGlowRef.current) {
          barGlowRef.current.style.left = `${Math.min(p * 92, 92)}%`;
        }
      } else if (elapsed < EMERGE_DURATION_MS + LASER_DURATION_MS) {
        // Phase 2: 3D Energy Laser Cut Sweeps Diagonally Through the Fox
        const lp = (elapsed - EMERGE_DURATION_MS) / LASER_DURATION_MS;
        if (!laserStarted) {
          laserStarted = true;
          laserGroup.visible = true;
        }

        // Sweep laser blade diagonally from top-right (+2.8, +2.2) across center to bottom-left (-2.8, -2.2)
        const sweep = easeOutExpo(lp);
        const sweepOffset = 2.6 - sweep * 5.2;
        laserGroup.position.set(sweepOffset * 0.62, startPosY + sweepOffset * 0.78, 1.35);
        const pulse = Math.sin(lp * Math.PI);
        laserCoreMat.opacity = 0.98 * pulse;
        laserGlowMat.opacity = 0.85 * pulse;
        laserOrangeMat.opacity = 0.72 * pulse;

        // Keep Fox & orbital rings gliding smoothly into the cut
        foxGroup.rotation.y += 0.025;
        outerRing.rotation.z += 0.085;
        orangeRing.rotation.z -= 0.075;

        if (barFillRef.current) {
          barFillRef.current.style.transform = `scaleX(${(0.92 + lp * 0.08).toFixed(3)})`;
        }
        if (barGlowRef.current) {
          barGlowRef.current.style.left = `${(92 + lp * 8).toFixed(1)}%`;
        }
      } else {
        // Phase 3: Clean Halving & Diagonal Split-Reveal
        if (!splitStarted) {
          splitStarted = true;
          laserGroup.visible = false;
          setSplitting(true);
          triggerReveal();

          // Activate opposing 3D clipping planes and reveal Half-B at exact pose
          foxHalfB.visible = true;
          foxHalfB.rotation.copy(foxGroup.rotation);
          foxHalfB.position.copy(foxGroup.position);
          cyanGlowMatB.emissiveIntensity = cyanGlowMat.emissiveIntensity;
          cyberEdgeMatB.opacity = cyberEdgeMat.opacity;

          halfAMaterials.forEach((m) => {
            m.clippingPlanes = [clipPlaneA];
            m.needsUpdate = true;
          });
          halfBMaterials.forEach((m) => {
            m.clippingPlanes = [clipPlaneB];
            m.needsUpdate = true;
          });

          if (barFillRef.current) barFillRef.current.style.transform = 'scaleX(1)';
          if (slashRef.current) {
            const { w, h } = getSize();
            const diagDeg = -(Math.atan2(h, w) * 180) / Math.PI;
            slashRef.current.style.opacity = '1';
            slashRef.current.style.transform = `translate(-50%, -50%) rotate(${diagDeg.toFixed(2)}deg) scaleX(1.18)`;
          }
        }

        const splitElapsed = elapsed - (EMERGE_DURATION_MS + LASER_DURATION_MS);
        const s = Math.min(splitElapsed / SPLIT_DURATION_MS, 1);
        const easedSplit = easeOutExpo(s);

        // Separate the two halved Fox sections along the diagonal with realistic 3D depth & counter-rotation
        const sepDist = easedSplit * 2.25;
        foxGroup.position.set(-sepDist * 0.78, sepDist * 0.62, easedSplit * 0.95);
        foxGroup.rotation.z += 0.012;
        foxGroup.rotation.y -= 0.016;
        foxGroup.rotation.x -= 0.007;

        foxHalfB.position.set(sepDist * 0.78, -sepDist * 0.62, -easedSplit * 1.25);
        foxHalfB.rotation.z -= 0.014;
        foxHalfB.rotation.y += 0.02;
        foxHalfB.rotation.x += 0.008;

        // Keep each half's clipping plane anchored to its moving center
        foxGroup.getWorldPosition(worldCenterA);
        foxHalfB.getWorldPosition(worldCenterB);
        clipPlaneA.setFromNormalAndCoplanarPoint(sliceNormalA, worldCenterA);
        clipPlaneB.setFromNormalAndCoplanarPoint(sliceNormalB, worldCenterB);

        // Directional camera depth & smooth orbital expansion
        camera.position.z = targetCamZ - easedSplit * 1.4;
        outerRing.rotation.z += 0.085;
        orangeRing.rotation.z -= 0.075;
        outerRing.scale.setScalar(1 + easedSplit * 0.42);
        orangeRing.scale.setScalar(1 + easedSplit * 0.52);

        const fadeOut = Math.max(1 - Math.pow(s, 1.4) * 1.15, 0);
        outerRingMat.opacity = 0.84 * fadeOut;
        orangeRingMat.opacity = 0.76 * fadeOut;
        trailMat.opacity = 0.85 * fadeOut;
        dustMat.opacity = 0.45 * fadeOut;
        renderer.domElement.style.opacity = String(fadeOut);
        renderer.domElement.style.filter = `blur(${(s * 4.5).toFixed(1)}px)`;

        if (slashRef.current) {
          const { w, h } = getSize();
          const diagDeg = -(Math.atan2(h, w) * 180) / Math.PI;
          slashRef.current.style.opacity = String(Math.max(1 - s * 1.45, 0));
          slashRef.current.style.transform = `translate(-50%, -50%) rotate(${diagDeg.toFixed(2)}deg) scaleX(${(1.18 + easedSplit * 0.25).toFixed(2)})`;
        }

        if (s >= 1) {
          completedRef.current = true;
          setExiting(true);
          setMounted(false);
          if (onCompleteRef.current) onCompleteRef.current();
          return;
        }
      }

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      clearTimeout(watchdog);
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [mounted, finishImmediately, triggerReveal]);

  if (!mounted) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="DIGIFOX Neo Technologies Loading"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden select-none ${
        splitting || exiting ? 'pointer-events-none' : ''
      }`}
    >
      {/* Top-Left Diagonal Shutter */}
      <div
        style={{
          clipPath: 'polygon(0 0, 100.5% 0, 0 100.5%)',
          background:
            'radial-gradient(circle at 46% 42%, #0c2b4a 0%, #06182b 45%, #020812 100%)',
          transition:
            'transform 700ms cubic-bezier(0.77, 0, 0.175, 1), filter 700ms cubic-bezier(0.77, 0, 0.175, 1)',
          transform: splitting
            ? 'translate3d(-106%, -106%, 0) scale(1.04)'
            : 'translate3d(0, 0, 0) scale(1)',
          filter: splitting ? 'blur(2px)' : 'blur(0px)',
          willChange: 'transform, filter'
        }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Bottom-Right Diagonal Shutter */}
      <div
        style={{
          clipPath: 'polygon(100% -0.5%, 100% 100%, -0.5% 100%)',
          background:
            'radial-gradient(circle at 48% 44%, #0d2e4f 0%, #051629 48%, #020811 100%)',
          transition:
            'transform 700ms cubic-bezier(0.77, 0, 0.175, 1), filter 700ms cubic-bezier(0.77, 0, 0.175, 1)',
          transform: splitting
            ? 'translate3d(106%, 106%, 0) scale(1.04)'
            : 'translate3d(0, 0, 0) scale(1)',
          filter: splitting ? 'blur(2px)' : 'blur(0px)',
          willChange: 'transform, filter'
        }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Restrained GPU-Accelerated Cyan-Orange Core Ambient Glow */}
      <div
        style={{
          transition: 'opacity 360ms ease-out, transform 600ms cubic-bezier(0.22, 1, 0.36, 1)',
          opacity: splitting ? 0 : 0.9,
          transform: splitting ? 'translate(-50%, -50%) scale(1.25)' : 'translate(-50%, -50%) scale(1)',
          background:
            'radial-gradient(circle, rgba(56,189,248,0.18) 0%, rgba(249,115,22,0.14) 38%, transparent 70%)'
        }}
        className="pointer-events-none absolute top-[44%] left-1/2 w-[480px] h-[480px] rounded-full"
      />

      {/* Sharp Diagonal Energy Slash Seam */}
      <div
        ref={slashRef}
        style={{
          opacity: 0,
          transform: 'translate(-50%, -50%) rotate(-32deg) scaleX(0.25)',
          transition: 'opacity 340ms ease-out, transform 420ms cubic-bezier(0.16, 1, 0.3, 1)',
          background:
            'linear-gradient(90deg, transparent 0%, #38bdf8 24%, #ffffff 50%, #f97316 76%, transparent 100%)',
          boxShadow: '0 0 28px 4px rgba(56,189,248,0.55), 0 0 42px 6px rgba(249,115,22,0.4)',
          willChange: 'transform, opacity'
        }}
        className="pointer-events-none absolute top-1/2 left-1/2 w-[170vmax] h-[3px] z-30"
      />

      {/* Skip Intro Button */}
      <button
        type="button"
        onClick={finishImmediately}
        style={{
          transition: 'opacity 200ms ease-out',
          opacity: splitting || exiting ? 0 : 1
        }}
        className="absolute top-6 right-6 sm:top-8 sm:right-8 z-30 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.18] border border-white/15 text-xs font-semibold text-slate-200 hover:text-white transition shadow-lg"
      >
        <span>Skip Intro</span>
        <ArrowRight className="w-3.5 h-3.5 text-[#f97316]" />
      </button>

      {/* 3D Fox Stage */}
      {webglReady ? (
        <div
          ref={stageRef}
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
        />
      ) : (
        <div
          style={{
            transition: 'opacity 260ms ease-out, transform 400ms ease-out',
            opacity: splitting ? 0 : 1,
            transform: splitting ? 'scale(1.12)' : 'scale(1)'
          }}
          className="relative z-20 mb-8 flex items-center justify-center"
        >
          <div className="relative w-44 h-44 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-[#38bdf8]/70 animate-spin" />
            <div className="absolute inset-3 rounded-full border border-[#f97316]/70" />
            <img
              src="/digifox-icon.jpg"
              alt="DIGIFOX Crest"
              className="w-32 h-32 rounded-full object-cover shadow-2xl border-2 border-[#f0b24d]/80"
            />
          </div>
        </div>
      )}

      {/* Lower-Third Wordmark & Animated Loading Bar */}
      <div
        style={{
          transition: 'opacity 220ms ease-out, transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          opacity: splitting || exiting ? 0 : 1,
          transform: splitting || exiting ? 'translateY(16px) scale(0.97)' : 'translateY(0) scale(1)',
          willChange: 'opacity, transform'
        }}
        className={`relative z-20 text-center px-6 max-w-lg w-full ${
          webglReady ? 'mt-auto pb-12 sm:pb-16' : ''
        }`}
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.06] border border-[#f97316]/35 text-[10px] font-bold uppercase tracking-[0.24em] text-[#f0b24d] mb-3">
          <Sparkles className="w-3 h-3 text-[#38bdf8]" />
          <span ref={phaseLabelRef}>INITIALIZING 3D CORE</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black tracking-[0.2em] text-white uppercase drop-shadow-[0_2px_16px_rgba(56,189,248,0.28)]">
          DIGIFOX <span className="text-[#f0b24d]">NEO</span>
        </h1>

        <p className="mt-1.5 text-xs sm:text-sm text-slate-300 tracking-wide">
          Enterprise Technology Solutions &bull; Engineering Training Centre
        </p>

        {/* Animated Loading Bar */}
        <div className="relative mt-5 mx-auto w-60 sm:w-72 h-1 rounded-full bg-white/10 overflow-hidden">
          <div
            ref={barFillRef}
            style={{ transform: 'scaleX(0)', transformOrigin: 'left center', willChange: 'transform' }}
            className="h-full w-full bg-gradient-to-r from-[#38bdf8] via-[#f97316] to-[#f0b24d]"
          />
          <div
            ref={barGlowRef}
            style={{ left: '0%', willChange: 'left' }}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-2.5 rounded-full bg-white/80 blur-[3px]"
          />
        </div>
      </div>
    </div>
  );
};

export default FoxIntroOverlay;
