import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, CheckCircle2, GripHorizontal, Sparkles } from 'lucide-react';
import { getServiceIcon } from '../../data/catalogData';

const WHEEL_COUNT = 22;
const TAU = Math.PI * 2;
const IDLE_VEL = 0.0012;

const ServiceRolodexWheel = ({ services = [], onEnquire }) => {
  const stageRef = useRef(null);
  const cardRefs = useRef([]);
  const rotationRef = useRef(0);
  const velRef = useRef(IDLE_VEL);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const totalMoveRef = useRef(0);
  const [frontCardIdx, setFrontCardIdx] = useState(0);
  const frontCardIdxRef = useRef(0);

  // Build exactly 22 cards distributed edge-out around the wheel from the available services
  const wheelCards = useMemo(() => {
    if (!services || services.length === 0) return [];
    return Array.from({ length: WHEEL_COUNT }, (_, i) => {
      const svc = services[i % services.length];
      return {
        wheelIndex: i,
        service: svc
      };
    });
  }, [services]);

  useEffect(() => {
    if (wheelCards.length === 0) return;

    let rafId = 0;
    const sortable = Array.from({ length: WHEEL_COUNT }, (_, i) => ({ idx: i, z: 0 }));

    const tick = () => {
      if (!draggingRef.current) {
        rotationRef.current += velRef.current;
        velRef.current += (IDLE_VEL - velRef.current) * 0.02;
      }

      const stage = stageRef.current;
      if (stage) {
        const w = stage.clientWidth || 320;
        const h = stage.clientHeight || 460;
        const R = 0.54 * Math.min(w, h);
        const rot = rotationRef.current;

        for (let i = 0; i < WHEEL_COUNT; i++) {
          const el = cardRefs.current[i];
          if (!el) continue;

          const a = rot + (i / WHEEL_COUNT) * TAU;
          const sinA = Math.sin(a);
          const cosA = Math.cos(a);

          const x = sinA * R;
          const z = cosA * R;
          const y = -cosA * R * 0.36;

          sortable[i].idx = i;
          sortable[i].z = z;

          const depth = (z / R + 1) / 2;
          const scale = 0.55 + depth * 0.55;
          const rotDeg = sinA * 14;
          const opacity = 0.30 + depth * 0.70;
          const brightness = 0.5 + depth * 0.7;

          el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
          el.style.opacity = opacity.toFixed(3);
          el.style.filter = `brightness(${brightness.toFixed(3)})`;
        }

        // Copy & sort ascending by z every frame so front overlaps back properly
        const ordered = sortable.slice().sort((a, b) => a.z - b.z);
        for (let i = 0; i < ordered.length; i++) {
          const el = cardRefs.current[ordered[i].idx];
          if (el) el.style.zIndex = String(i + 1);
        }

        const topCard = ordered[ordered.length - 1];
        if (topCard && topCard.idx !== frontCardIdxRef.current) {
          frontCardIdxRef.current = topCard.idx;
          setFrontCardIdx(topCard.idx);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [wheelCards.length]);

  const handlePointerDown = (e) => {
    if (e.target.closest('button, a')) return;
    draggingRef.current = true;
    velRef.current = 0;
    lastXRef.current = e.clientX;
    totalMoveRef.current = 0;
    try {
      stageRef.current?.setPointerCapture(e.pointerId);
    } catch (err) { }
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    totalMoveRef.current += Math.abs(dx);
    const step = dx * 0.0045;
    rotationRef.current += step;
    velRef.current = step;
  };

  const handlePointerEnd = (e) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      if (stageRef.current?.hasPointerCapture(e.pointerId)) {
        stageRef.current.releasePointerCapture(e.pointerId);
      }
    } catch (err) { }
  };

  const spinToServiceIndex = (svcIndex) => {
    const targetAngle = -((svcIndex / WHEEL_COUNT) * TAU);
    // Shortest angular delta toward front (a ≡ 0 mod TAU)
    let diff = (targetAngle - rotationRef.current) % TAU;
    if (diff > Math.PI) diff -= TAU;
    if (diff < -Math.PI) diff += TAU;
    velRef.current = diff * 0.14;
  };

  const activeService = wheelCards[frontCardIdx]?.service || services[0];

  return (
    <div className="space-y-8 relative">
      {/* Interactive Drag Hint Placed Cleanly Above Stage (Zero Card Overlap) */}
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#071c30]/85 border border-white/15 text-[11px] font-semibold text-slate-200 shadow-lg backdrop-blur-md">
          <GripHorizontal className="w-3.5 h-3.5 text-[#e0a648]" />
          <span>Drag horizontally to spin &amp; throw the 22-card Services Wheel</span>
        </div>
      </div>

      {/* Unboxed 3D Rolodex Stage with Motion Gradients & Orbital Artifacts */}
      <div className="relative">
        {/* Ambient Motion Gradients (No Square Container) */}
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] sm:w-[560px] h-[280px] sm:h-[380px] rounded-full bg-[radial-gradient(circle,rgba(198,138,43,0.22)_0%,rgba(56,189,248,0.12)_45%,transparent_72%)] blur-3xl"
        />

        {/* Floating 3D Orbital Ring Artifacts */}
        <motion.div
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] sm:w-[520px] h-[340px] sm:h-[520px] rounded-full border border-dashed border-[#C68A2B]/20"
        />
        <motion.div
          aria-hidden="true"
          animate={{ rotate: -360 }}
          transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] sm:w-[400px] h-[260px] sm:h-[400px] rounded-full border border-sky-400/15"
        />

        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          aria-label="Our Services Interactive 3D Rolodex Wheel"
          className="relative w-full h-[460px] sm:h-[520px] lg:h-[560px] overflow-visible cursor-grab active:cursor-grabbing select-none touch-none"
        >
          {wheelCards.map(({ wheelIndex, service }) => (
            <div
              key={wheelIndex}
              ref={(el) => {
                cardRefs.current[wheelIndex] = el;
              }}
              style={{
                left: '50%',
                top: '50%',
                willChange: 'transform, opacity, filter'
              }}
              className="absolute w-[200px] sm:w-[238px] lg:w-[258px] h-[248px] sm:h-[278px] lg:h-[296px] rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#0b2743]/95 via-[#081e34]/95 to-[#041323]/95 border border-white/15 hover:border-[#C68A2B]/45 shadow-2xl flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#0f2942] border border-white/10 flex items-center justify-center shrink-0">
                    {getServiceIcon(service.id)}
                  </div>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#C68A2B]/15 border border-[#C68A2B]/40 text-[#e0a648]">
                    {service.number || String((wheelIndex % services.length) + 1).padStart(2, '0')} • #{String(wheelIndex + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1">
                  {service.category || 'Services'}
                </div>

                <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug mb-2">
                  {service.title}
                </h3>

                <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed line-clamp-3">
                  {service.tagline}
                </p>
              </div>

              <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                <Link
                  to={`/services#${service.id}`}
                  className="text-[11px] font-semibold text-slate-200 hover:text-[#e0a648] inline-flex items-center gap-1 transition-colors"
                >
                  <span>Details</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
                <button
                  type="button"
                  onClick={() => onEnquire && onEnquire(service.title)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-[11px] transition shadow-sm"
                >
                  Enquire
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Focused Front Service Dossier & Quick-Select Strip with Smooth Transitions */}
      <AnimatePresence mode="wait">
        {activeService && (
          <motion.div
            key={activeService.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative bg-gradient-to-br from-[#081e34]/95 via-[#07192c]/95 to-[#041221]/95 backdrop-blur-xl rounded-2xl border border-white/15 p-5 sm:p-6 shadow-xl space-y-4 overflow-hidden"
          >
            <div className="pointer-events-none absolute -right-12 -top-12 w-40 h-40 rounded-full bg-[#C68A2B]/10 blur-2xl" />
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#0f2942] border border-white/10 flex items-center justify-center shrink-0">
                  {getServiceIcon(activeService.id)}
                </div>
                <div>
                  <div className="text-[11px] font-mono font-bold text-[#e0a648] uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3" />
                    <span>Featured In Front • {activeService.number ? `${activeService.number} · ` : ''}{activeService.category}</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-white">{activeService.title}</h3>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                to={`/services#${activeService.id}`}
                className="h-9 px-4 rounded-lg bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
              >
                <span>Learn More</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => onEnquire && onEnquire(activeService.title)}
                className="btn-sheen h-9 px-4 rounded-lg bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition shadow"
              >
                <span>Enquire Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(activeService.features || []).slice(0, 4).map((feat, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5 flex flex-wrap gap-1.5 lg:justify-end">
              {services.map((svc, idx) => {
                const isFrontSvc = activeService.id === svc.id;
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => spinToServiceIndex(idx)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                      isFrontSvc
                        ? 'bg-[#C68A2B] border-[#C68A2B] text-slate-950'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {svc.number || `0${idx + 1}`}
                  </button>
                );
              })}
            </div>
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ServiceRolodexWheel;
