import type { Transition, Variants } from 'framer-motion'

export const softSpring: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 30,
  mass: 0.8,
}

/** Snappy tab / overlay fades — less travel, less bounce. */
export const tabTransition: Transition = {
  type: 'tween',
  duration: 0.22,
  ease: [0.22, 1, 0.36, 1],
}

/** Shared enter/exit for tabs and nested settings screens. */
export const tabPageVariants: Variants = {
  enter: { opacity: 0, y: 6 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4 },
}

export const dialogTransition: Transition = {
  type: 'tween',
  duration: 0.2,
  ease: [0.22, 1, 0.36, 1],
}

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: softSpring,
  },
}

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: 0.35, ease: 'easeOut' },
  },
}

export const stagger: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.04,
    },
  },
}

export const listItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: softSpring,
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.18 },
  },
}

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  show: {
    opacity: 1,
    scale: 1,
    transition: softSpring,
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: 0.18 },
  },
}
