import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { SPRING_ELASTIC, MOTION_EASE } from './MotionPrimitives';

const HowWeWork3DCarousel = ({ pillars = [] }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const canvasHostRef = useRef(null);
  const targetSpinRef = useRef(0);

  const count = pillars.length;
  const activePillar = pillars[activeIdx] || pillars[0];
  const prevIdx = count > 0 ? (activeIdx - 1 + count) % count : 0;
  const nextIdx = count > 0 ? (activeIdx + 1) % count : 0;

  const stepCard = (delta) => {
    if (count === 0) return;
    setDirection(delta >= 0 ? 1 : -1);
    setActiveIdx((prev) => (prev + delta + count) % count);
    targetSpinRef.current += delta * (Math.PI * 0.66);
  };

  const selectCard = (idx) => {
    if (idx === activeIdx || count === 0) return;
    const forwardDist = (idx - activeIdx + count) % count;
    const backwardDist = (activeIdx - idx + count) % count;
    const dir = forwardDist <= backwardDist ? 1 : -1;
    setDirection(dir);
    setActiveIdx(idx);
    targetSpinRef.current += dir * (Math.PI * 0.66);
  };

  // Interactive WebGL 3D backdrop synced with card swaps
  useEffect(() => {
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

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
        opacity: 0.34
      });
      const outerRing = new THREE.Mesh(ringGeo, ringMat);
      outerRing.rotation.x = 1.05;
      group.add(outerRing);

      const coreGeo = new THREE.IcosahedronGeometry(1.35, 1);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.22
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
        opacity: 0.65
      });
      const points = new THREE.Points(ptsGeo, ptsMat);
      group.add(points);

      let currentSpin = 0;
      const animate = () => {
        currentSpin += (targetSpinRef.current - currentSpin) * 0.08;
        group.rotation.y = currentSpin + performance.now() * 0.00018;
        coreMesh.rotation.x += 0.0025;
        outerRing.rotation.z -= 0.0018;
        renderer.render(scene, camera);
        frameId = window.requestAnimationFrame(animate);
      };
      frameId = window.requestAnimationFrame(animate);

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
        window.cancelAnimationFrame(frameId);
        if (resizeObserver) resizeObserver.disconnect();
        ringGeo.dispose();
        ringMat.dispose();
        coreGeo.dispose();
        coreMat.dispose();
        ptsGeo.dispose();
        ptsMat.dispose();
        if (renderer) {
          renderer.dispose();
          if (renderer.domElement && renderer.domElement.parentNode === host) {
            host.removeChild(renderer.domElement);
          }
        }
      };
    } catch (e) {
      return undefined;
    }
  }, []);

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
    <div className="space-y-6">
      {/* 3D Step Selector Menu */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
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
                  layoutId="how-we-work-pill"
                  transition={SPRING_ELASTIC}
                  className="absolute inset-0 rounded-xl bg-[#C68A2B]"
                />
              )}
              <span className="relative z-10">{p.number}. {p.tag}</span>
            </button>
          );
        })}
      </div>

      {/* WebGL 3D Stage + Side-by-Side Card-Swapping Viewport */}
      <div className="relative py-4">
        <div
          ref={canvasHostRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-80"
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
            className="hidden lg:flex lg:col-span-3 flex-col justify-between text-left h-[280px] rounded-2xl p-5 bg-[#07192c]/80 backdrop-blur-md border border-white/10 hover:border-[#C68A2B]/40 opacity-65 hover:opacity-95 transition-opacity shadow-xl cursor-pointer"
          >
            <div className="space-y-2">
              <span className="text-[11px] font-mono font-bold text-[#e0a648]">
                ← Previous • {pillars[prevIdx]?.number}
              </span>
              <h4 className="text-sm font-bold text-white leading-snug">
                {pillars[prevIdx]?.title}
              </h4>
              <p className="text-xs text-slate-400 line-clamp-3">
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
                className="touch-pan-y bg-[#081e34]/95 backdrop-blur-xl rounded-2xl p-6 sm:p-8 border border-[#C68A2B]/45 shadow-2xl shadow-black/45 flex flex-col justify-between min-h-[330px]"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#0f2942] border border-white/10 flex items-center justify-center shrink-0">
                      {activePillar.icon}
                    </div>
                    <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-[#C68A2B]/15 border border-[#C68A2B]/35 text-[#e0a648]">
                      {activePillar.tag} • {activeIdx + 1} / {count}
                    </span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-extrabold text-white">
                    {activePillar.title}
                  </h3>

                  <p className="text-sm text-slate-300 leading-relaxed">
                    {activePillar.description}
                  </p>

                  <ul className="space-y-2 pt-1">
                    {activePillar.points.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5 mt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-400">
                    {activePillar.footerLabel}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stepCard(-1)}
                      aria-label="Previous pillar"
                      className="lg:hidden h-9 w-9 rounded-lg bg-[#0d2740] border border-white/15 text-slate-200 inline-flex items-center justify-center"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepCard(1)}
                      aria-label="Next pillar"
                      className="lg:hidden h-9 w-9 rounded-lg bg-[#0d2740] border border-white/15 text-slate-200 inline-flex items-center justify-center"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <Link
                      to={activePillar.to}
                      className="btn-sheen h-10 px-4 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition shadow-sm"
                    >
                      <span>{activePillar.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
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
            className="hidden lg:flex lg:col-span-3 flex-col justify-between text-left h-[280px] rounded-2xl p-5 bg-[#07192c]/80 backdrop-blur-md border border-white/10 hover:border-[#C68A2B]/40 opacity-65 hover:opacity-95 transition-opacity shadow-xl cursor-pointer"
          >
            <div className="space-y-2">
              <span className="text-[11px] font-mono font-bold text-[#e0a648]">
                Next • {pillars[nextIdx]?.number} →
              </span>
              <h4 className="text-sm font-bold text-white leading-snug">
                {pillars[nextIdx]?.title}
              </h4>
              <p className="text-xs text-slate-400 line-clamp-3">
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
