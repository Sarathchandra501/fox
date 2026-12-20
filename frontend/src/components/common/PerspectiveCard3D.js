import React, { useRef } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate
} from 'framer-motion';

/**
 * GPU-composited interactive card: smooth cursor 3D tilt on desktop pointers,
 * flicker-free tactile scale feedback on touchscreens.
 */
const PerspectiveCard3D = ({ children, className = '' }) => {
  const cardRef = useRef(null);
  const rawX = useMotionValue(0.5);
  const rawY = useMotionValue(0.5);
  const hovered = useMotionValue(0);

  const springX = useSpring(rawX, { stiffness: 280, damping: 28, mass: 0.7 });
  const springY = useSpring(rawY, { stiffness: 280, damping: 28, mass: 0.7 });
  const springHover = useSpring(hovered, { stiffness: 260, damping: 26 });

  const rotateX = useTransform(springY, [0, 1], [3, -3]);
  const rotateY = useTransform(springX, [0, 1], [-3, 3]);
  const liftY = useTransform(springHover, [0, 1], [0, -2]);
  const spotX = useTransform(springX, [0, 1], ['0%', '100%']);
  const spotY = useTransform(springY, [0, 1], ['0%', '100%']);

  const spotlightBg = useMotionTemplate`radial-gradient(320px circle at ${spotX} ${spotY}, rgba(255, 255, 255, 0.04), rgba(198, 138, 43, 0.03) 45%, transparent 74%)`;

  const cachedRectRef = useRef(null);
  const onPointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = cachedRectRef.current || el.getBoundingClientRect();
    cachedRectRef.current = rect;
    if (rect.width <= 0 || rect.height <= 0) return;
    rawX.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
    rawY.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
    hovered.set(1);
  };

  const resetPointer = () => {
    cachedRectRef.current = null;
    rawX.set(0.5);
    rawY.set(0.5);
    hovered.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onPointerMove={onPointerMove}
      onPointerCancel={resetPointer}
      onPointerLeave={resetPointer}
      style={{
        transformPerspective: 1100,
        rotateX,
        rotateY,
        y: liftY
      }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.7 }}
      className={`relative overflow-hidden touch-manipulation flex flex-col justify-between ${className}`}
    >
      <motion.div
        aria-hidden="true"
        style={{ opacity: springHover, background: spotlightBg }}
        className="pointer-events-none absolute inset-0"
      />
      <div className="relative z-10 flex-1 flex flex-col justify-between">{children}</div>
    </motion.div>
  );
};

export default PerspectiveCard3D;
