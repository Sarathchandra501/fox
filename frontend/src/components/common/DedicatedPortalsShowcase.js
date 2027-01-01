import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate
} from 'framer-motion';
import { ArrowRight, UserCheck } from 'lucide-react';
import PortalPreviewMockup from './PortalPreviewMockup';
import { WhipAndSnapText, MOTION_EASE } from './MotionPrimitives';

const DedicatedPortalsShowcase = ({
  roles = [],
  activeRoleTab,
  onSelectRole,
  onSwipeRole
}) => {
  const containerRef = useRef(null);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );
  const isSectionActive = isInView && isTabVisible;

  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(50);
  const smoothX = useSpring(pointerX, { stiffness: 140, damping: 24 });
  const smoothY = useSpring(pointerY, { stiffness: 140, damping: 24 });
  const tiltX = useTransform(smoothY, [0, 100], [4, -4]);
  const tiltY = useTransform(smoothX, [0, 100], [-5, 5]);
  const interactiveGradient = useMotionTemplate`radial-gradient(520px circle at ${smoothX}% ${smoothY}%, rgba(198,138,43,0.18), rgba(56,189,248,0.10) 45%, transparent 74%)`;

  useEffect(() => {
    const node = containerRef.current;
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

  const cachedRectRef = useRef(null);
  const handlePointerMove = (e) => {
    const rect = cachedRectRef.current || containerRef.current?.getBoundingClientRect();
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

  const currentRole = roles.find((r) => r.id === activeRoleTab) || roles[0];
  if (!currentRole) return null;

  return (
    <section className="relative z-10 isolate py-16 sm:py-24 bg-[#041323]/80 border-t border-white/[0.08] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          className="text-center max-w-2xl mx-auto mb-8 space-y-2.5"
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.45, ease: MOTION_EASE }}
        >
          <span className="text-xs font-bold text-[#e0a648] uppercase tracking-wider bg-white/[0.05] px-3.5 py-1 rounded-full border border-white/10 inline-flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-[#C68A2B]" aria-hidden="true" />
            Dedicated Portals
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
            <WhipAndSnapText trigger="scroll">
              Integrated Learning, Administration &amp; Academic Monitoring
            </WhipAndSnapText>
          </h2>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45, delay: 0.14, ease: MOTION_EASE }}
            className="text-sm sm:text-base text-slate-300"
          >
            Our digital platform brings together program delivery, student participation, technical mentorship and institutional evaluation through dedicated role-based workspaces.
          </motion.p>
        </motion.div>

        {/* Role Selector Tabs */}
        <div
          role="tablist"
          aria-label="Dedicated Portal Roles"
          className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-8"
        >
          {roles.map((role) => {
            const selected = activeRoleTab === role.id;
            return (
              <motion.button
                key={role.id}
                role="tab"
                aria-selected={selected}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelectRole(role.id)}
                className={`liquid-swap-item relative h-10 px-4 rounded-full text-xs sm:text-sm font-semibold transition border touch-manipulation ${
                  selected
                    ? 'text-[#fef3c7] border-transparent'
                    : 'bg-[#0b2136]/90 text-slate-200 border-white/10 hover:border-[#38bdf8]/40 hover:text-white'
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId="portal-role-pill"
                    transition={{ type: 'spring', stiffness: 270, damping: 20, mass: 0.9 }}
                    className="liquid-nav-pill absolute inset-0 rounded-full pointer-events-none"
                  />
                )}
                <span className="relative z-10">{role.label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Motion Gradients & Geometric Artifacts Stage */}
        <div
          ref={containerRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="relative"
        >
          {/* Pointer-Responsive Motion Gradient */}
          <motion.div
            aria-hidden="true"
            style={{ background: interactiveGradient }}
            className="pointer-events-none absolute -inset-4 rounded-3xl transition-opacity duration-300"
          />

          {/* Ambient Pulsing Motion Glow (paused off-screen / tab hidden) */}
          <motion.div
            aria-hidden="true"
            animate={isSectionActive ? { scale: [1, 1.07, 1], opacity: [0.24, 0.44, 0.24] } : false}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[540px] h-[220px] sm:h-[320px] rounded-full bg-[radial-gradient(circle,rgba(198,138,43,0.16)_0%,rgba(56,189,248,0.10)_50%,transparent_74%)] blur-3xl"
          />

          {/* Orbital Ring & Geometric Artifacts */}
          <motion.div
            aria-hidden="true"
            style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 900 }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
          >
            <motion.div
              animate={isSectionActive ? { rotate: 360 } : false}
              transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
              className="w-[300px] sm:w-[480px] h-[300px] sm:h-[480px] rounded-full border border-dashed border-[#C68A2B]/20 relative"
            >
              <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-[#e0a648]/65 shadow-[0_0_10px_rgba(224,166,72,0.75)]" />
            </motion.div>
            <motion.div
              animate={isSectionActive ? { rotate: -360 } : false}
              transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
              className="absolute w-[220px] sm:w-[340px] h-[220px] sm:h-[340px] rounded-full border border-sky-400/15"
            >
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-sky-300/70 shadow-[0_0_8px_rgba(125,211,252,0.8)]" />
            </motion.div>
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentRole.id}
              onPanEnd={onSwipeRole}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: MOTION_EASE }}
              className="relative z-10 touch-pan-y bg-[#081e34]/95 rounded-2xl border border-white/10 shadow-xl shadow-black/30 p-5 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center"
            >
              <div className="lg:col-span-6 space-y-4">
                <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-[#C68A2B]/15 text-[#e0a648] border border-[#C68A2B]/30">
                  {currentRole.badge}
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white">{currentRole.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{currentRole.summary}</p>
                <div className="space-y-2 pt-1">
                  {currentRole.highlights.slice(0, 3).map((item, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#C68A2B] shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2">
                  <Link
                    to={currentRole.ctaLink}
                    className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-sm font-bold inline-flex items-center gap-2 transition shadow-sm"
                  >
                    <span>{currentRole.ctaText}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <PortalPreviewMockup roleId={currentRole.id} />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};

export default DedicatedPortalsShowcase;
