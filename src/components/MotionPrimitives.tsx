import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

export interface CardOriginRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const MODAL_SPRING = {
  type: 'spring' as const,
  stiffness: 310,
  damping: 29,
  mass: 0.82,
};

export const MODAL_TRANSITION = {
  duration: 0.2,
  ease: [0.16, 1, 0.3, 1] as const,
};

export const MODAL_BACKDROP_VARIANTS = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

export const MODAL_PANEL_VARIANTS = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 8, scale: 0.985 },
};

export function handleSpecularPointerMove(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty('--glass-x', `${e.clientX - rect.left}px`);
  el.style.setProperty('--glass-y', `${e.clientY - rect.top}px`);
}

interface ModalMotionBackdropProps {
  id?: string;
  className: string;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  children: React.ReactNode;
}

export const ModalMotionBackdrop: React.FC<ModalMotionBackdropProps> = ({
  id,
  className,
  onClick,
  children,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      id={id}
      className={className}
      onClick={onClick}
      initial={prefersReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={prefersReduced ? { opacity: 0, transition: { duration: 0.01 } } : { opacity: 0 }}
      transition={prefersReduced ? { duration: 0.01 } : { duration: 0.22, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
};

interface ModalMotionPanelProps {
  id?: string;
  className: string;
  originRect?: CardOriginRect | null;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  children: React.ReactNode;
}

export const ModalMotionPanel: React.FC<ModalMotionPanelProps> = ({
  id,
  className,
  originRect,
  onClick,
  children,
}) => {
  const prefersReduced = useReducedMotion();

  const morphTransforms = useMemo(() => {
    if (prefersReduced || !originRect || typeof window === 'undefined') {
      return null;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // On small screens, keep reliable vertical slide+scale fallback
    if (vw < 640 || originRect.width <= 0 || originRect.height <= 0) {
      return null;
    }
    const targetW = Math.min(1024, vw - 48);
    const originCx = originRect.left + originRect.width / 2;
    const originCy = originRect.top + originRect.height / 2;
    const dx = Math.max(-vw * 0.45, Math.min(vw * 0.45, originCx - vw / 2));
    const dy = Math.max(-vh * 0.42, Math.min(vh * 0.42, originCy - vh / 2));
    const initialScale = Math.max(0.24, Math.min(0.68, originRect.width / targetW));
    return { dx, dy, initialScale };
  }, [originRect, prefersReduced]);

  const initialProps = prefersReduced
    ? false
    : morphTransforms
      ? {
          opacity: 0.25,
          x: morphTransforms.dx,
          y: morphTransforms.dy,
          scale: morphTransforms.initialScale,
        }
      : { opacity: 0, y: 14, scale: 0.975 };

  const exitProps = prefersReduced
    ? { opacity: 0, transition: { duration: 0.01 } }
    : morphTransforms
      ? {
          opacity: 0,
          x: morphTransforms.dx * 0.55,
          y: morphTransforms.dy * 0.55,
          scale: Math.min(0.88, morphTransforms.initialScale + 0.2),
        }
      : { opacity: 0, y: 8, scale: 0.985 };

  return (
    <motion.div
      id={id}
      className={className}
      onClick={onClick}
      initial={initialProps}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      exit={exitProps}
      transition={prefersReduced ? { duration: 0.01 } : MODAL_SPRING}
    >
      {children}
    </motion.div>
  );
};

interface MagneticWrapProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

export const MagneticWrap: React.FC<MagneticWrapProps> = ({
  children,
  className = '',
  strength = 6,
}) => {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 20, mass: 0.5 });
  const y = useSpring(rawY, { stiffness: 320, damping: 20, mass: 0.5 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType !== 'mouse' || !ref.current) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / Math.max(1, rect.width / 2);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / Math.max(1, rect.height / 2);
    rawX.set(Math.max(-1, Math.min(1, relX)) * strength);
    rawY.set(Math.max(-1, Math.min(1, relY)) * (strength * 0.65));
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const GlobalFluidSpotlight: React.FC = () => {
  const prefersReduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const mouseX = useMotionValue(-999);
  const mouseY = useMotionValue(-999);
  const smoothX = useSpring(mouseX, { stiffness: 170, damping: 26, mass: 0.6 });
  const smoothY = useSpring(mouseY, { stiffness: 170, damping: 26, mass: 0.6 });
  const background = useMotionTemplate`radial-gradient(420px circle at ${smoothX}px ${smoothY}px, rgba(229, 9, 20, 0.085), rgba(229, 9, 20, 0.025) 45%, transparent 72%)`;

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') {
      setEnabled(false);
      return;
    }
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, [prefersReduced]);

  useEffect(() => {
    if (!enabled) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible((v) => (v ? v : true));
    };
    const onLeave = () => setVisible(false);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled || prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] mix-blend-screen transition-opacity duration-300"
      style={{
        background,
        opacity: visible ? 1 : 0,
      }}
    />
  );
};

interface AnimatedCounterProps {
  value: number;
  formatter?: (val: number) => string;
  className?: string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  formatter = (v) => v.toLocaleString(),
  className,
}) => {
  const prefersReduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(value);
  const prevValueRef = useRef<number>(value);

  useEffect(() => {
    const start = prevValueRef.current;
    const end = value;
    prevValueRef.current = value;

    if (prefersReduced || start === end) {
      setDisplayValue(end);
      return;
    }

    const duration = 440;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      // Ola-style springy easeOutQuart settle
      const eased = 1 - Math.pow(1 - progress, 4);
      const current = Math.round(start + (end - start) * eased);
      setDisplayValue(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefersReduced]);

  return <span className={`inline-block tabular-nums ${className || ''}`}>{formatter(displayValue)}</span>;
};
