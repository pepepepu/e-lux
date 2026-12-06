import { useRef, type ReactNode } from "react";
import { dur, gsap, stagger, useGSAP } from "../lib/motion";

/**
 * Anima a entrada dos filhos diretos em cascata.
 * Troque `animationKey` (ex.: id do módulo) para animar de novo.
 */
export function StaggerList({
  children,
  animationKey,
  className = "stack",
}: {
  children: ReactNode;
  animationKey: string | number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!ref.current) return;
      gsap.from(ref.current.children, {
        y: 14,
        autoAlpha: 0,
        duration: dur(0.45),
        stagger: stagger(0.06),
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
      });
    },
    { dependencies: [animationKey], scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
