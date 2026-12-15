import type { Transition, Variants } from "motion/react";

export const SPRING_SNAPPY: Transition = {
  type: "spring",
  visualDuration: 0.28,
  bounce: 0.14,
};

export const SPRING_GENTLE: Transition = {
  type: "spring",
  visualDuration: 0.42,
  bounce: 0.1,
};

export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export const SECTION_TRANSITION: Variants = {
  initial: { opacity: 0, y: 14 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: EASE_EDITORIAL },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.18, ease: "easeIn" },
  },
};

export const STAGGER_CONTAINER: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
    },
  },
};

export const FADE_UP_ITEM: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: EASE_EDITORIAL },
  },
};
