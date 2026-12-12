import React, { useRef } from 'react';
import {
  motion,
  useScroll,
  useSpring,
  useMotionValue,
  useTransform,
  useMotionTemplate
} from 'framer-motion';

export const MOTION_EASE = [0.22, 1, 0.36, 1];
export const SPRING_TACTILE = { type: 'spring', stiffness: 380, damping: 28, mass: 0.8 };
export const SPRING_GENTLE = { type: 'spring', stiffness: 220, damping: 26 };
export const SPRING_ELASTIC = { type: 'spring', stiffness: 340, damping: 16, mass: 0.75 };

/**
 * Top viewport scroll progress indicator synced with spring physics.
 */
export const ScrollProgressBar = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-[3px] z-[70] bg-gradient-to-r from-[#9e6d1f] via-[#C68A2B] to-[#e0a648] pointer-events-none print:hidden"
    />
  );
};

/**
 * 3D perspective route transition wrapper.
 */
export const PageTransition = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 10, scale: 0.994 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: -8, scale: 0.996 }}
    transition={{ duration: 0.22, ease: MOTION_EASE }}
    className="w-full"
  >
    {children}
  </motion.div>
);

const gridVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.035,
      delayChildren: 0
    }
  }
};

const item3DVariants = {
  hidden: {
    opacity: 0,
    y: 12
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: MOTION_EASE }
  }
};

export const StaggerGrid = ({ children, className = '' }) => (
  <motion.div
    variants={gridVariants}
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, amount: 'some' }}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerItem = ({ children, className = '' }) => (
  <motion.div
    variants={item3DVariants}
    className={className}
  >
    {children}
  </motion.div>
);

const WHIP_EASE = [0.12, 1, 0.2, 1];

/**
 * Horizontal whip-and-snap text entrance animation:
 * rapid horizontal sweep with directional motion blur + currentColor tinted trail,
 * snapping cleanly to crisp focus on load or scroll with zero layout shift.
 */
export const WhipAndSnapText = ({
  as = 'span',
  children,
  className = '',
  trigger = 'scroll',
  delay = 0
}) => {
  const MotionTag = motion[as] || motion.span;
  const isLoad = trigger === 'load';

  const mainMotionProps = isLoad
    ? {
        initial: {
          opacity: 0,
          x: -56,
          skewX: -12,
          filter: 'blur(9px)'
        },
        animate: {
          opacity: 1,
          x: 0,
          skewX: 0,
          filter: 'blur(0px)'
        }
      }
    : {
        initial: {
          opacity: 0,
          x: -56,
          skewX: -12,
          filter: 'blur(9px)'
        },
        whileInView: {
          opacity: 1,
          x: 0,
          skewX: 0,
          filter: 'blur(0px)'
        },
        viewport: { once: true, amount: 'some' }
      };

  const trailMotionProps = isLoad
    ? {
        initial: { opacity: 0.5, x: -84, skewX: -18, filter: 'blur(12px)' },
        animate: { opacity: 0, x: 0, skewX: 0, filter: 'blur(0px)' }
      }
    : {
        initial: { opacity: 0.5, x: -84, skewX: -18, filter: 'blur(12px)' },
        whileInView: { opacity: 0, x: 0, skewX: 0, filter: 'blur(0px)' },
        viewport: { once: true, amount: 'some' }
      };

  return (
    <span className="relative inline-block">
      <motion.span
        aria-hidden="true"
        {...trailMotionProps}
        transition={{ duration: 0.48, delay, ease: WHIP_EASE }}
        style={{ color: 'currentColor', willChange: 'transform, opacity, filter' }}
        className={`pointer-events-none select-none absolute inset-0 opacity-0 ${className}`}
      >
        {children}
      </motion.span>
      <MotionTag
        {...mainMotionProps}
        transition={{ duration: 0.52, delay, ease: WHIP_EASE }}
        style={{ willChange: 'transform, opacity, filter' }}
        className={`inline-block ${className}`}
      >
        {children}
      </MotionTag>
    </span>
  );
};

/**
 * Elastic spring text reveal (zero layout shift, preserves all existing styles).
 */
export const ElasticText = ({
  as = 'span',
  children,
  className = '',
  trigger = 'scroll',
  delay = 0
}) => {
  const MotionTag = motion[as] || motion.span;
  const props = trigger === 'load'
    ? {
        initial: { opacity: 0, y: 18, scale: 0.96 },
        animate: { opacity: 1, y: 0, scale: 1 }
      }
    : {
        initial: { opacity: 0, y: 18, scale: 0.96 },
        whileInView: { opacity: 1, y: 0, scale: 1 },
        viewport: { once: true, amount: 'some' }
      };

  return (
    <MotionTag
      {...props}
      transition={{ ...SPRING_ELASTIC, delay }}
      style={{ willChange: 'transform, opacity' }}
      className={`inline-block ${className}`}
    >
      {children}
    </MotionTag>
  );
};

/**
 * Interactive 3D spatial surface using Framer Motion values (zero React re-renders on pointermove).
 */
export const DepthSurface3D = ({
  children,
  className = '',
  tiltStrength = 4.5,
  spotlightColor = 'rgba(255, 255, 255, 0.045)',
  interactiveTap = false
}) => {
  const ref = useRef(null);
  const rawX = useMotionValue(0.5);
  const rawY = useMotionValue(0.5);
  const isHovered = useMotionValue(0);

  const smoothX = useSpring(rawX, { stiffness: 280, damping: 28, mass: 0.7 });
  const smoothY = useSpring(rawY, { stiffness: 280, damping: 28, mass: 0.7 });
  const smoothHover = useSpring(isHovered, { stiffness: 260, damping: 26 });

  const rotateX = useTransform(smoothY, [0, 1], [tiltStrength, -tiltStrength]);
  const rotateY = useTransform(smoothX, [0, 1], [-tiltStrength, tiltStrength]);
  const spotX = useTransform(smoothX, [0, 1], ['0%', '100%']);
  const spotY = useTransform(smoothY, [0, 1], ['0%', '100%']);

  const spotlightBg = useMotionTemplate`radial-gradient(360px circle at ${spotX} ${spotY}, ${spotlightColor}, transparent 72%)`;

  const resetPointer = () => {
    rawX.set(0.5);
    rawY.set(0.5);
    isHovered.set(0);
  };

  const onPointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    rawX.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
    rawY.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
    isHovered.set(1);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerCancel={resetPointer}
      onPointerLeave={resetPointer}
      style={{
        transformPerspective: 1100,
        rotateX,
        rotateY
      }}
      whileTap={interactiveTap ? { scale: 0.99 } : undefined}
      transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.7 }}
      className={`relative overflow-hidden touch-manipulation ${className}`}
    >
      <motion.div
        aria-hidden="true"
        style={{ opacity: smoothHover, background: spotlightBg }}
        className="pointer-events-none absolute inset-0"
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
};

/**
 * Scroll-linked 3D depth parallax wrapper.
 */
export const Parallax3DLayer = ({ children, offset = 24, className = '' }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start']
  });
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  const smoothY = useSpring(y, { stiffness: 180, damping: 28 });

  return (
    <motion.div ref={ref} style={{ y: smoothY }} className={className}>
      {children}
    </motion.div>
  );
};

/**
 * Subtle floating 3D geometric artifact for dark hero / showcase accents.
 */
export const FloatingArtifact3D = ({ className = '', size = 56, delay = 0, tone = 'teal' }) => {
  const borderCls =
    tone === 'gold'
      ? 'border-[#C68A2B]/25 bg-[#C68A2B]/5'
      : 'border-white/10 bg-[#1F4E5F]/15';

  return (
    <motion.div
      aria-hidden="true"
      style={{ width: size, height: size, transformPerspective: 800 }}
      animate={{
        y: [-6, 6, -6],
        rotateX: [12, -12, 12],
        rotateY: [-16, 16, -16],
        rotateZ: [0, 8, 0]
      }}
      transition={{
        duration: 7,
        delay,
        repeat: Infinity,
        ease: 'easeInOut'
      }}
      className={`pointer-events-none rounded-2xl border backdrop-blur-sm ${borderCls} ${className}`}
    />
  );
};
