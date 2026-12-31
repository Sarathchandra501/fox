import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MOTION_EASE } from './MotionPrimitives';

/**
 * 3D perspective scroll-triggered section reveal with intersection + reduced-motion safety.
 */
const Reveal3DSection = ({ children, className = '', delayMs = 0 }) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (
      typeof window !== 'undefined' &&
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        typeof IntersectionObserver === 'undefined')
    ) {
      setVisible(true);
      return undefined;
    }

    // Immediately reveal elements already within/near the viewport (avoids stuck opacity:0 on route transitions)
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 120 && rect.bottom > -120) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: '0px 0px 80px 0px' }
    );

    observer.observe(el);

    // Safety fallback so a page or footer can never stay stuck invisible
    const safetyTimer = setTimeout(() => {
      setVisible(true);
      observer.disconnect();
    }, 500);

    return () => {
      clearTimeout(safetyTimer);
      observer.disconnect();
    };
  }, []);

  return (
    <motion.div
      ref={ref}
      initial={false}
      animate={
        visible
          ? { opacity: 1, y: 0 }
          : { opacity: 0, y: 12 }
      }
      transition={{
        duration: 0.3,
        delay: delayMs / 1000,
        ease: MOTION_EASE
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export default Reveal3DSection;
