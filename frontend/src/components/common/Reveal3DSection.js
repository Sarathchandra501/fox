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
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: '0px 0px 40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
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
