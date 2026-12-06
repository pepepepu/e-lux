import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";

gsap.registerPlugin(useGSAP);

const reducedQuery =
  typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

/** true quando o sistema pede menos movimento. */
export const prefersReducedMotion = () => reducedQuery?.matches ?? false;

/** Duração respeitando prefers-reduced-motion (vira 0 = sem animação). */
export const dur = (seconds: number) => (prefersReducedMotion() ? 0 : seconds);

/** Stagger respeitando prefers-reduced-motion. */
export const stagger = (seconds: number) => (prefersReducedMotion() ? 0 : seconds);

export { gsap, useGSAP };
