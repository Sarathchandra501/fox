import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { getServiceIcon } from '../../data/catalogData';

const WHEEL_COUNT = 22;
const TAU = Math.PI * 2;
const IDLE_VEL = 0.0012;

const ServiceRolodexWheel = ({ services = [], onEnquire }) => {
  const stageRef = useRef(null);
  const cardRefs = useRef([]);
  const rotationRef = useRef(0);
  const targetRotRef = useRef(null);
  const velRef = useRef(IDLE_VEL);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const lastYRef = useRef(0);
  const axisLockRef = useRef(null); // 'x' | 'y' | null
  const totalMoveRef = useRef(0);
  const [selectedSvcIdx, setSelectedSvcIdx] = useState(0);
  const selectedSvcIdxRef = useRef(0);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );
  const isSectionActive = isInView && isTabVisible;

  // Build exactly 22 cards distributed edge-out around the wheel from the available services
  const wheelCards = useMemo(() => {
    if (!services || services.length === 0) return [];
    return Array.from({ length: WHEEL_COUNT }, (_, i) => {
      const svc = services[i % services.length];
      return {
        wheelIndex: i,
        svcIndex: i % services.length,
        service: svc
      };
    });
  }, [services]);

  useEffect(() => {
    if (wheelCards.length === 0 || services.length === 0) return;

    let rafId = 0;
    let inView = false;
    let initialized = false;
    let isDisposed = false;
    let lastTickTime = performance.now();
    let stageW = stageRef.current?.clientWidth || 320;
    let stageH = stageRef.current?.clientHeight || 460;

    const stageResizeObserver = typeof ResizeObserver !== 'undefined' && stageRef.current
      ? new ResizeObserver((entries) => {
          const rect = entries[0]?.contentRect;
          if (rect && rect.width > 0) {
            stageW = rect.width;
            stageH = rect.height || 460;
          }
        })
      : null;
    if (stageResizeObserver && stageRef.current) {
      stageResizeObserver.observe(stageRef.current);
    }

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (isDisposed || rafId !== 0 || document.hidden) return;
      if (visObserver && !inView) return;
      lastTickTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const visObserver = typeof IntersectionObserver !== 'undefined' && stageRef.current
      ? new IntersectionObserver(
          (entries) => {
            inView = entries[0]?.isIntersecting ?? true;
            setIsInView(inView);
            if (inView && !document.hidden) {
              startLoop();
            } else {
              stopLoop();
            }
          },
          { threshold: 0.02 }
        )
      : null;
    if (visObserver && stageRef.current) visObserver.observe(stageRef.current);

    const onVisibilityChange = () => {
      const visible = !document.hidden;
      setIsTabVisible(visible);
      if (visible && (!visObserver || inView)) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    function tick() {
      if (isDisposed || (initialized && ((visObserver && !inView) || document.hidden))) {
        rafId = 0;
        return;
      }
      initialized = true;
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTickTime) / 1000, 0.001), 0.05);
      lastTickTime = now;
      const frameScale = dt * 60;

      if (!draggingRef.current) {
        if (targetRotRef.current !== null) {
          // Smooth frame-rate-independent ease directly to snapped/clicked target angle
          const diff = targetRotRef.current - rotationRef.current;
          if (Math.abs(diff) < 0.0018) {
            rotationRef.current = targetRotRef.current;
            targetRotRef.current = null;
            velRef.current = IDLE_VEL;
          } else {
            const snapLerp = 1 - Math.exp(-14 * dt);
            rotationRef.current += diff * snapLerp;
          }
        } else {
          rotationRef.current += velRef.current * frameScale;
          const velLerp = 1 - Math.exp(-1.5 * dt);
          velRef.current += (IDLE_VEL - velRef.current) * velLerp;
        }
      }

      const stage = stageRef.current;
      if (stage) {
        const w = stageW;
        const h = stageH;
        const R = Math.min(w * 0.46, h * 0.54);
        const rot = rotationRef.current;
        let topIdx = 0;
        let topZ = -Infinity;

        for (let i = 0; i < WHEEL_COUNT; i++) {
          const el = cardRefs.current[i];
          if (!el) continue;

          const a = rot + (i / WHEEL_COUNT) * TAU;
          const sinA = Math.sin(a);
          const cosA = Math.cos(a);

          const x = sinA * R;
          const z = cosA * R;
          const y = -cosA * R * 0.36;

          if (z > topZ) {
            topZ = z;
            topIdx = i;
          }

          const depth = (z / R + 1) / 2;
          if (depth < 0.14) {
            if (el.style.visibility !== 'hidden') {
              el.style.visibility = 'hidden';
              el.style.pointerEvents = 'none';
            }
            continue;
          }
          if (el.style.visibility !== 'visible') {
            el.style.visibility = 'visible';
          }

          const scale = 0.56 + depth * 0.52;
          const rotDeg = sinA * 12;
          const opacity = depth > 0.82 ? 1 : 0.32 + depth * 0.68;

          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${rotDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
          el.style.opacity = opacity.toFixed(2);
          el.style.zIndex = String(Math.round(depth * 1000) + 1);
          el.style.pointerEvents = depth > 0.45 ? 'auto' : 'none';
        }

        // Only update active dossier during calm idle rotation (never mid-drag, preventing 01-06 flicker)
        if (!draggingRef.current && targetRotRef.current === null && Math.abs(velRef.current) <= 0.004) {
          if (topZ > R * 0.85) {
            const nextSvcIdx = topIdx % services.length;
            if (nextSvcIdx !== selectedSvcIdxRef.current) {
              selectedSvcIdxRef.current = nextSvcIdx;
              setSelectedSvcIdx(nextSvcIdx);
            }
          }
        }
      }

      if (!isDisposed && (!visObserver || inView) && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    }

    tick();
    return () => {
      isDisposed = true;
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (visObserver) visObserver.disconnect();
      if (stageResizeObserver) stageResizeObserver.disconnect();
    };
  }, [wheelCards.length, services.length]);

  const handlePointerDown = (e) => {
    if (e.target.closest('button, a')) return;
    targetRotRef.current = null;
    draggingRef.current = true;
    axisLockRef.current = e.pointerType === 'touch' ? null : 'x';
    velRef.current = 0;
    lastXRef.current = e.clientX;
    lastYRef.current = e.clientY;
    totalMoveRef.current = 0;
    if (e.pointerType !== 'touch') {
      try {
        stageRef.current?.setPointerCapture(e.pointerId);
      } catch (err) { }
    }
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    const dy = e.clientY - lastYRef.current;

    if (axisLockRef.current === null) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        // Vertical scroll gesture on mobile: release drag so page scrolls smoothly
        axisLockRef.current = 'y';
        draggingRef.current = false;
        velRef.current = IDLE_VEL;
        return;
      }
      axisLockRef.current = 'x';
      try {
        stageRef.current?.setPointerCapture(e.pointerId);
      } catch (err) { }
    }

    lastXRef.current = e.clientX;
    lastYRef.current = e.clientY;
    const clampedDx = Math.max(-48, Math.min(48, dx));
    totalMoveRef.current += Math.abs(clampedDx);
    const sensitivity = e.pointerType === 'touch' ? 0.0055 : 0.0045;
    const step = Math.max(-0.18, Math.min(0.18, clampedDx * sensitivity));
    rotationRef.current += step;
    velRef.current = step;
  };

  const handlePointerEnd = (e) => {
    if (!draggingRef.current) {
      axisLockRef.current = null;
      return;
    }
    draggingRef.current = false;
    axisLockRef.current = null;
    try {
      if (stageRef.current?.hasPointerCapture(e.pointerId)) {
        stageRef.current.releasePointerCapture(e.pointerId);
      }
    } catch (err) { }

    // Smooth magnetic snap to the card the user dragged/flicked toward
    if (services.length > 0 && totalMoveRef.current >= 3) {
      const projectedRot = rotationRef.current + Math.max(-0.45, Math.min(0.45, velRef.current * 8));
      let bestWheelIdx = 0;
      let bestTarget = projectedRot;
      let bestAbsDiff = Infinity;

      for (let i = 0; i < WHEEL_COUNT; i++) {
        const baseAngle = -((i / WHEEL_COUNT) * TAU);
        let diff = (baseAngle - projectedRot) % TAU;
        if (diff > Math.PI) diff -= TAU;
        if (diff < -Math.PI) diff += TAU;
        if (Math.abs(diff) < bestAbsDiff) {
          bestAbsDiff = Math.abs(diff);
          bestWheelIdx = i;
          bestTarget = projectedRot + diff;
        }
      }

      // Compute shortest path from current rotationRef.current to bestTarget
      let snapDiff = (bestTarget - rotationRef.current) % TAU;
      if (snapDiff > Math.PI) snapDiff -= TAU;
      if (snapDiff < -Math.PI) snapDiff += TAU;

      targetRotRef.current = rotationRef.current + snapDiff;
      velRef.current = 0;

      const snappedSvcIdx = bestWheelIdx % services.length;
      if (snappedSvcIdx !== selectedSvcIdxRef.current) {
        selectedSvcIdxRef.current = snappedSvcIdx;
        setSelectedSvcIdx(snappedSvcIdx);
      }
    }
  };

  const spinToServiceIndex = (svcIndex, specificWheelIndex = null) => {
    if (!services.length) return;
    selectedSvcIdxRef.current = svcIndex;
    setSelectedSvcIdx(svcIndex);

    // Pick the nearest matching wheel card so rotation path is short & smooth
    let bestTarget = rotationRef.current;
    let bestAbsDiff = Infinity;

    const candidates = specificWheelIndex !== null
      ? [specificWheelIndex]
      : Array.from({ length: WHEEL_COUNT }, (_, i) => i).filter((i) => i % services.length === svcIndex);

    for (const idx of candidates) {
      const baseAngle = -((idx / WHEEL_COUNT) * TAU);
      let diff = (baseAngle - rotationRef.current) % TAU;
      if (diff > Math.PI) diff -= TAU;
      if (diff < -Math.PI) diff += TAU;
      if (Math.abs(diff) < bestAbsDiff) {
        bestAbsDiff = Math.abs(diff);
        bestTarget = rotationRef.current + diff;
      }
    }

    targetRotRef.current = bestTarget;
    velRef.current = 0;
  };

  const activeService = services[selectedSvcIdx] || services[0];

  return (
    <div className="space-y-8 relative">
      {/* Unboxed 3D Rolodex Stage with Motion Gradients & Orbital Artifacts */}
      <div className="relative">
        <motion.div
          aria-hidden="true"
          animate={isSectionActive ? { scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35] } : false}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] sm:w-[560px] h-[280px] sm:h-[380px] rounded-full bg-[radial-gradient(circle,rgba(198,138,43,0.22)_0%,rgba(56,189,248,0.12)_45%,transparent_72%)] blur-3xl"
        />

        <motion.div
          aria-hidden="true"
          animate={isSectionActive ? { rotate: 360 } : false}
          transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] sm:w-[520px] h-[340px] sm:h-[520px] rounded-full border border-dashed border-[#C68A2B]/20"
        />
        <motion.div
          aria-hidden="true"
          animate={isSectionActive ? { rotate: -360 } : false}
          transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] sm:w-[400px] h-[260px] sm:h-[400px] rounded-full border border-sky-400/15"
        />

        <div
          ref={stageRef}
          aria-hidden="true"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onLostPointerCapture={handlePointerEnd}
          className="relative w-full h-[460px] sm:h-[520px] lg:h-[560px] overflow-visible cursor-grab active:cursor-grabbing select-none touch-pan-y"
        >
          {wheelCards.map(({ wheelIndex, svcIndex, service }) => (
            <div
              key={wheelIndex}
              ref={(el) => {
                cardRefs.current[wheelIndex] = el;
              }}
              onClick={() => {
                if (totalMoveRef.current < 8) {
                  spinToServiceIndex(svcIndex, wheelIndex);
                }
              }}
              style={{
                left: '50%',
                top: '50%',
                willChange: 'transform',
                contain: 'layout style paint',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden'
              }}
              className="absolute w-[212px] sm:w-[244px] lg:w-[264px] h-[272px] sm:h-[296px] lg:h-[314px] rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#0b2743] via-[#081e34] to-[#041323] border border-white/15 hover:border-[#C68A2B]/55 shadow-2xl flex flex-col justify-between gap-2 overflow-hidden cursor-pointer"
            >
              <div className="min-h-0 flex-1 overflow-hidden">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="w-9 h-9 rounded-xl bg-[#0f2942] border border-white/10 flex items-center justify-center shrink-0">
                    {getServiceIcon(service.id)}
                  </div>
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#C68A2B]/15 border border-[#C68A2B]/40 text-[#e0a648] shrink-0 whitespace-nowrap">
                    {service.number || String(svcIndex + 1).padStart(2, '0')} • #{String(wheelIndex + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1 truncate">
                  {service.category || 'Services'}
                </div>

                <h3 className="text-sm sm:text-[15px] font-extrabold text-white leading-snug mb-1.5 line-clamp-2 break-words">
                  {service.title}
                </h3>

                <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed line-clamp-2 sm:line-clamp-3 break-words">
                  {service.tagline}
                </p>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 shrink-0">
                <Link
                  to={`/services/${service.id}`}
                  tabIndex={-1}
                  className="text-[11px] font-semibold text-slate-200 hover:text-[#e0a648] inline-flex items-center gap-1 transition-colors"
                >
                  <span>Details</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
                <button
                  type="button"
                  tabIndex={-1}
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

      {/* Focused Front Service Dossier (Stable Outer Shell + Persistent 01-06 Switcher) */}
      {activeService && (
        <div className="relative bg-gradient-to-br from-[#081e34]/95 via-[#07192c]/95 to-[#041221]/95 backdrop-blur-xl rounded-2xl border border-white/15 p-5 sm:p-6 shadow-xl space-y-4 overflow-hidden">
          <div className="pointer-events-none absolute -right-12 -top-12 w-40 h-40 rounded-full bg-[#C68A2B]/10 blur-2xl" />

          {/* Smooth Dossier Transition Below */}
          <motion.div
            key={activeService.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4 min-h-[250px] sm:min-h-[195px]"
          >
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-xl bg-[#0f2942] border border-white/10 flex items-center justify-center shrink-0">
                    {getServiceIcon(activeService.id)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-mono font-bold text-[#e0a648] uppercase tracking-wider flex items-center gap-1.5 flex-wrap">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span className="break-anywhere">
                        {activeService.number || String(selectedSvcIdx + 1).padStart(2, '0')} In Front . {activeService.category}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-xl font-extrabold text-white leading-snug mt-0.5 break-anywhere">{activeService.title}</h3>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <Link
                    to={`/services#${activeService.id}`}
                    aria-label={`Explore ${activeService.title}`}
                    className="h-9 px-4 rounded-lg bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <span>Explore {activeService.title}</span>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(activeService.features || []).slice(0, 4).map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#C68A2B] shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
          </motion.div>

          {/* Persistent Numbered 01–06 Switcher (Never Unmounts -> Zero Flicker) */}
          <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Select Service Track (01–0{services.length})
            </span>
            <div className="grid grid-cols-6 gap-1 sm:gap-1.5 w-full sm:w-auto sm:flex sm:flex-wrap">
              {services.map((svc, idx) => {
                const isFrontSvc = activeService.id === svc.id;
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => spinToServiceIndex(idx)}
                    className={`liquid-swap-item relative px-0 sm:px-3 py-1.5 rounded-full text-xs font-bold border transition-colors text-center ${
                      isFrontSvc
                        ? 'text-[#fef3c7] border-transparent'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-[#38bdf8]/40 hover:text-white'
                    }`}
                  >
                    {isFrontSvc && (
                      <motion.span
                        layoutId="rolodex-active-num"
                        transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                        className="liquid-nav-pill absolute inset-0 rounded-full pointer-events-none"
                      />
                    )}
                    <span className="relative z-10">{svc.number || `0${idx + 1}`}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServiceRolodexWheel;
