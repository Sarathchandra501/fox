import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { isSoftwareWebGL } from '../../utils/webglCapability';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, useMotionTemplate } from 'framer-motion';
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { SPRING_ELASTIC, MOTION_EASE } from './MotionPrimitives';

const HowWeWork3DCarousel = ({
  pillars = [],
  layoutGroupId = 'how-we-work-pill',
  autoPlayMs = 4500
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );
  const isSectionActive = isInView && isTabVisible;
  const canvasHostRef = useRef(null);
  const stageContainerRef = useRef(null);
  const targetSpinRef = useRef(0);
  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(50);
  const smoothX = useSpring(pointerX, { stiffness: 140, damping: 22 });
  const smoothY = useSpring(pointerY, { stiffness: 140, damping: 22 });
  const tiltX = useTransform(smoothY, [0, 100], [6, -6]);
  const tiltY = useTransform(smoothX, [0, 100], [-8, 8]);
  const interactiveGradient = useMotionTemplate`radial-gradient(540px circle at ${smoothX}% ${smoothY}%, rgba(198,138,43,0.24), rgba(56,189,248,0.13) 42%, transparent 74%)`;

  const cachedRectRef = useRef(null);
  const handlePointerMove = (e) => {
    const rect = cachedRectRef.current || stageContainerRef.current?.getBoundingClientRect();
    cachedRectRef.current = rect;
    if (!rect || rect.width === 0 || rect.height === 0) return;
    pointerX.set(Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)));
    pointerY.set(Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)));
  };

  const handlePointerLeave = () => {
    cachedRectRef.current = null;
    pointerX.set(50);
    pointerY.set(50);
  };

  const count = pillars.length;
  const activePillar = pillars[activeIdx] || pillars[0];
  const prevIdx = count > 0 ? (activeIdx - 1 + count) % count : 0;
  const nextIdx = count > 0 ? (activeIdx + 1) % count : 0;

  const advanceCard = useCallback((delta) => {
    if (count === 0) return;
    setDirection(delta >= 0 ? 1 : -1);
    setActiveIdx((prev) => (prev + delta + count) % count);
    targetSpinRef.current += delta * (Math.PI * 0.66);
  }, [count]);

  const stepCard = (delta) => {
    setIsPaused(true);
    advanceCard(delta);
  };

  const selectCard = (idx) => {
    setIsPaused(true);
    if (idx === activeIdx || count === 0) return;
    const forwardDist = (idx - activeIdx + count) % count;
    const backwardDist = (activeIdx - idx + count) % count;
    const dir = forwardDist <= backwardDist ? 1 : -1;
    setDirection(dir);
    setActiveIdx(idx);
    targetSpinRef.current += dir * (Math.PI * 0.66);
  };

  // Track section viewport visibility and browser tab visibility
  useEffect(() => {
    const node = stageContainerRef.current;
    let observer = null;
    if (node && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          setIsInView(entries[0]?.isIntersecting ?? true);
        },
        { threshold: 0.02 }
      );
      observer.observe(node);
    }

    const onVisibilityChange = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (observer) observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  // Periodically advance one card at a time; pauses when clicked, off-screen, or tab hidden
  useEffect(() => {
    if (count <= 1 || isPaused || !autoPlayMs || !isSectionActive) return undefined;
    const timer = window.setInterval(() => {
      advanceCard(1);
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [count, isPaused, autoPlayMs, isSectionActive, advanceCard]);

  // Interactive WebGL 3D backdrop synced with card swaps
  const [nearViewport, setNearViewport] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (nearViewport) return undefined;
    const host = canvasHostRef.current;
    if (!host || typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearViewport(true);
          io.disconnect();
        }
      },
      { rootMargin: '250px 0px' }
    );
    io.observe(host);
    return () => io.disconnect();
  }, [nearViewport]);

  useEffect(() => {
    if (!nearViewport) return undefined;
    if (isSoftwareWebGL()) return undefined;
    const host = canvasHostRef.current;
    if (!host) return undefined;

    let renderer = null;
    let frameId = 0;
    let resizeObserver = null;

    try {
      const scene = new THREE.Scene();
      const width = host.clientWidth || 720;
      const height = host.clientHeight || 420;
      const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
      camera.position.set(0, 0.2, 6.2);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance', stencil: false });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height);
      renderer.setClearColor(0x000000, 0);
      host.innerHTML = '';
      host.appendChild(renderer.domElement);

      const group = new THREE.Group();
      scene.add(group);

      const ringGeo = new THREE.TorusGeometry(2.15, 0.025, 16, 96);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xc68a2b,
        transparent: true,
        opacity: 0.36
      });
      const outerRing = new THREE.Mesh(ringGeo, ringMat);
      outerRing.rotation.x = 1.05;
      group.add(outerRing);

      const coreGeo = new THREE.IcosahedronGeometry(1.35, 1);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.24
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      group.add(coreMesh);

      const particleCount = 72;
      const pos = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const theta = (i / particleCount) * Math.PI * 2;
        const radius = 2.4 + (i % 5) * 0.28;
        pos[i * 3] = Math.cos(theta) * radius;
        pos[i * 3 + 1] = Math.sin(theta * 2) * 0.75;
        pos[i * 3 + 2] = Math.sin(theta) * radius * 0.65;
      }
      const ptsGeo = new THREE.BufferGeometry();
      ptsGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const ptsMat = new THREE.PointsMaterial({
        color: 0xe0a648,
        size: 0.06,
        transparent: true,
        opacity: 0.68
      });
      const points = new THREE.Points(ptsGeo, ptsMat);
      group.add(points);

      let currentSpin = 0;
      let inView = false;
      let isDisposed = false;

      const stopLoop = () => {
        if (frameId !== 0) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }
      };

      const startLoop = () => {
        if (isDisposed || frameId !== 0 || document.hidden) return;
        if (visObserver && !inView) return;
        frameId = window.requestAnimationFrame(animate);
      };

      const visObserver = typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              inView = entries[0]?.isIntersecting ?? true;
              if (inView && !document.hidden) {
                startLoop();
              } else {
                stopLoop();
              }
            },
            { threshold: 0.02 }
          )
        : null;
      if (visObserver) visObserver.observe(host);

      const onVisibilityChange = () => {
        if (!document.hidden && (!visObserver || inView)) {
          startLoop();
        } else {
          stopLoop();
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      function animate() {
        if (isDisposed || (visObserver && !inView) || document.hidden) {
          frameId = 0;
          return;
        }
        currentSpin += (targetSpinRef.current - currentSpin) * 0.08;
        const pxNorm = (smoothX.get() - 50) / 50;
        const pyNorm = (smoothY.get() - 50) / 50;
        group.rotation.y = currentSpin + performance.now() * 0.00018 + pxNorm * 0.35;
        group.rotation.x = pyNorm * 0.22;
        coreMesh.rotation.x += 0.0025;
        outerRing.rotation.z -= 0.0018;
        renderer.render(scene, camera);

        if (!isDisposed && (!visObserver || inView) && !document.hidden) {
          frameId = window.requestAnimationFrame(animate);
        } else {
          frameId = 0;
        }
      }

      renderer.render(scene, camera);
      startLoop();

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          if (!host || !renderer) return;
          const nw = host.clientWidth || 720;
          const nh = host.clientHeight || 420;
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh);
        });
        resizeObserver.observe(host);
      }

      return () => {
        isDisposed = true;
        stopLoop();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (visObserver) visObserver.disconnect();
        if (resizeObserver) resizeObserver.disconnect();
        ringGeo.dispose();
        ringMat.dispose();
        coreGeo.dispose();
        coreMat.dispose();
        ptsGeo.dispose();
        ptsMat.dispose();
        if (renderer) {
          renderer.dispose();
          if (typeof renderer.forceContextLoss === 'function') {
            renderer.forceContextLoss();
          }
          if (renderer.domElement && renderer.domElement.parentNode === host) {
            host.removeChild(renderer.domElement);
          }
        }
      };
    } catch (e) {
      return undefined;
    }
  }, [nearViewport]);

  if (!activePillar) return null;

  const cardVariants = {
    enter: (dir) => ({
      opacity: 0,
      x: dir > 0 ? 110 : -110,
      rotateY: dir > 0 ? 18 : -18,
      scale: 0.92
    }),
    center: {
      opacity: 1,
      x: 0,
      rotateY: 0,
      scale: 1
    },
    exit: (dir) => ({
      opacity: 0,
      x: dir > 0 ? -110 : 110,
      rotateY: dir > 0 ? -18 : 18,
      scale: 0.92
    })
  };

  return (
    <div className="space-y-6 relative">
      {/* 3D Step Selector Menu */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 relative z-10">
        {pillars.map((p, idx) => {
          const selected = idx === activeIdx;
          return (
            <button
              key={p.number}
              type="button"
              onClick={() => selectCard(idx)}
              className={`relative px-4 py-2 rounded-xl text-xs font-bold border transition ${
                selected
                  ? 'text-slate-950 border-[#C68A2B] shadow-md'
                  : 'bg-[#081e34]/90 text-slate-300 border-white/10 hover:border-white/25 hover:text-white'
              }`}
            >
              {selected && (
                <motion.span
                  layoutId={layoutGroupId}
                  transition={SPRING_ELASTIC}
                  className="absolute inset-0 rounded-xl bg-[#C68A2B]"
                />
              )}
              <span className="relative z-10">{p.number}. {p.tag}</span>
            </button>
          );
        })}
      </div>

      {/* WebGL 3D Stage + Interactive Motion Gradients + Orbital Artifacts + Side-by-Side Card-Swapping Viewport */}
      <div
        ref={stageContainerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative py-4"
      >
        {/* Pointer-Interactive Motion Gradient */}
        <motion.div
          aria-hidden="true"
          style={{ background: interactiveGradient }}
          className="pointer-events-none absolute -inset-4 rounded-3xl transition-opacity duration-300"
        />
        <motion.div
          aria-hidden="true"
          animate={isSectionActive ? { scale: [1, 1.1, 1], opacity: [0.3, 0.55, 0.3] } : false}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] sm:w-[560px] h-[240px] sm:h-[340px] rounded-full bg-[radial-gradient(circle,rgba(198,138,43,0.18)_0%,rgba(56,189,248,0.12)_48%,transparent_74%)] blur-3xl"
        />

        {/* Pointer-Responsive Orbital Ring & Geometric Artifacts */}
        <motion.div
          aria-hidden="true"
          style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 900 }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <motion.div
            animate={isSectionActive ? { rotate: 360 } : false}
            transition={{ duration: 46, repeat: Infinity, ease: 'linear' }}
            className="w-[290px] sm:w-[460px] h-[290px] sm:h-[460px] rounded-full border border-dashed border-[#C68A2B]/25 relative"
          >
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-[#e0a648]/70 shadow-[0_0_10px_rgba(224,166,72,0.8)]" />
          </motion.div>
          <motion.div
            animate={isSectionActive ? { rotate: -360 } : false}
            transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}
            className="absolute w-[210px] sm:w-[340px] h-[210px] sm:h-[340px] rounded-full border border-sky-400/20"
          >
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-sky-300/75 shadow-[0_0_8px_rgba(125,211,252,0.85)]" />
          </motion.div>
        </motion.div>

        <div
          ref={canvasHostRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-85"
        />

        <div
          style={{ perspective: 1300 }}
          className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
        >
          {/* Left Side Preview Card (Click to Swap Back) */}
          <motion.button
            type="button"
            onClick={() => stepCard(-1)}
            whileHover={{ scale: 0.96, rotateY: 12 }}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_ELASTIC}
            style={{ transform: 'rotateY(18deg) scale(0.92)' }}
            className="hidden lg:flex lg:col-span-3 flex-col justify-between text-left h-[280px] rounded-2xl p-5 bg-[#07192c]/92 border border-white/10 hover:border-[#C68A2B]/40 opacity-65 hover:opacity-95 transition-opacity shadow-xl cursor-pointer overflow-hidden"
          >
            <div className="space-y-2 min-h-0 overflow-hidden">
              <span className="text-[11px] font-mono font-bold text-[#e0a648] block truncate">
                ← Previous • {pillars[prevIdx]?.number}
              </span>
              <h3 className="text-sm font-bold text-white leading-snug line-clamp-2 break-words">
                {pillars[prevIdx]?.title}
              </h3>
              <p className="text-xs text-slate-400 line-clamp-3 break-words">
                {pillars[prevIdx]?.description}
              </p>
            </div>
            <span className="text-[11px] font-semibold text-slate-300 inline-flex items-center gap-1">
              <ChevronLeft className="w-3.5 h-3.5 text-[#e0a648]" /> Swap In
            </span>
          </motion.button>

          {/* Center Active 3D Card (One Card Swapping at a Time) */}
          <div className="lg:col-span-6">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={activePillar.number}
                custom={direction}
                variants={cardVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.42, ease: MOTION_EASE }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -50) stepCard(1);
                  else if (info.offset.x > 50) stepCard(-1);
                }}
                style={{ transformStyle: 'preserve-3d' }}
                className="relative overflow-hidden touch-pan-y bg-gradient-to-br from-[#0a233c]/95 via-[#081e34]/95 to-[#041221]/95 rounded-2xl p-6 sm:p-8 border border-[#C68A2B]/45 shadow-2xl shadow-black/45 flex flex-col justify-between min-h-[320px]"
              >
                <div className="pointer-events-none absolute -right-12 -top-12 w-40 h-40 rounded-full bg-[#C68A2B]/12 blur-2xl" />
                <div className="relative z-10 space-y-4 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="w-12 h-12 rounded-xl bg-[#0f2942] border border-white/10 flex items-center justify-center shrink-0">
                      {activePillar.icon}
                    </div>
                    <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-[#C68A2B]/15 border border-[#C68A2B]/35 text-[#e0a648] inline-flex items-center gap-1.5 max-w-full">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span className="truncate">{activePillar.tag} • {activeIdx + 1} / {count}</span>
                    </span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-extrabold text-white break-words">
                    {activePillar.title}
                  </h3>

                  <p className="text-sm text-slate-300 leading-relaxed break-words">
                    {activePillar.description}
                  </p>

                  {Array.isArray(activePillar.points) && activePillar.points.length > 0 && (
                    <ul className="space-y-2 pt-1">
                      {activePillar.points.map((pt, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-200">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#e0a648] shrink-0" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="relative z-10 pt-5 mt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-400">
                    {activePillar.footerLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stepCard(-1)}
                      aria-label="Previous card"
                      className="lg:hidden h-9 w-9 rounded-lg bg-[#0d2740] border border-white/15 text-slate-200 inline-flex items-center justify-center"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepCard(1)}
                      aria-label="Next card"
                      className="lg:hidden h-9 w-9 rounded-lg bg-[#0d2740] border border-white/15 text-slate-200 inline-flex items-center justify-center"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    {activePillar.to && (
                      <Link
                        to={activePillar.to}
                        className="btn-sheen h-10 px-4 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition shadow-sm"
                      >
                        <span>{activePillar.cta || 'Explore'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Side Preview Card (Click to Swap Forward) */}
          <motion.button
            type="button"
            onClick={() => stepCard(1)}
            whileHover={{ scale: 0.96, rotateY: -12 }}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_ELASTIC}
            style={{ transform: 'rotateY(-18deg) scale(0.92)' }}
            className="hidden lg:flex lg:col-span-3 flex-col justify-between text-left h-[280px] rounded-2xl p-5 bg-[#07192c]/92 border border-white/10 hover:border-[#C68A2B]/40 opacity-65 hover:opacity-95 transition-opacity shadow-xl cursor-pointer overflow-hidden"
          >
            <div className="space-y-2 min-h-0 overflow-hidden">
              <span className="text-[11px] font-mono font-bold text-[#e0a648] block truncate">
                Next • {pillars[nextIdx]?.number} →
              </span>
              <h3 className="text-sm font-bold text-white leading-snug line-clamp-2 break-words">
                {pillars[nextIdx]?.title}
              </h3>
              <p className="text-xs text-slate-400 line-clamp-3 break-words">
                {pillars[nextIdx]?.description}
              </p>
            </div>
            <span className="text-[11px] font-semibold text-slate-300 inline-flex items-center gap-1">
              Swap In <ChevronRight className="w-3.5 h-3.5 text-[#e0a648]" />
            </span>
          </motion.button>
        </div>
      </div>
    </div>
  );
};

export default HowWeWork3DCarousel;
