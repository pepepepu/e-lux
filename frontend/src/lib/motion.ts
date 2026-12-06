import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";

gsap.registerPlugin(useGSAP);

const reducedQuery =
  typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

export const prefersReducedMotion = () => reducedQuery?.matches ?? false;

export const dur = (seconds: number) => (prefersReducedMotion() ? 0 : seconds);

export const stagger = (seconds: number) => (prefersReducedMotion() ? 0 : seconds);

export { gsap, useGSAP };
