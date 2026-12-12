import { Check, Lock } from "@phosphor-icons/react";
import { useRef } from "react";
import { DURATION, dur, EASE, enterFrom, gsap, STAGGER, stagger, useGSAP } from "../lib/motion";
import { CourseCard, type CourseCardProps } from "./CourseCard";

export type TrackCourse = Omit<CourseCardProps, "selected" | "onSelect" | "showPosition"> & { id: string };

type Props = {
  courses: TrackCourse[];
  selectedId?: string;
  onSelect: (id: string) => void;
  animationKey: string;
};

export function TrackPath({ courses, selectedId, onSelect, animationKey }: Props) {
  const ref = useRef<HTMLOListElement>(null);
  const currentId = courses.find((c) => c.status === "AVAILABLE")?.id;

  useGSAP(
    () => {
      gsap.from(".trail__item", enterFrom({ stagger: stagger(STAGGER) }));
      gsap.from(".trail__node", {
        scale: 0.7,
        duration: dur(DURATION.enter),
        stagger: stagger(STAGGER),
        ease: EASE.out,
        clearProps: "transform",
      });
    },
    { scope: ref, dependencies: [animationKey] },
  );

  return (
    <ol ref={ref} className="trail" aria-label="Trilha do módulo">
      {courses.map(({ id, ...card }) => {
        const course = { id, ...card };
        const state =
          course.status === "COMPLETED" ? "completed" : course.status === "LOCKED" ? "locked" : "open";
        const isCurrent = course.id === currentId;
        return (
          <li
            key={course.id}
            className="trail__item"
            data-state={state}
            data-current={isCurrent}
            aria-current={isCurrent ? "step" : undefined}
          >
            <span className="trail__node" aria-hidden="true">
              {state === "completed" ? (
                <Check size={18} weight="bold" />
              ) : state === "locked" ? (
                <Lock size={16} weight="duotone" />
              ) : (
                course.position
              )}
            </span>
            <CourseCard
              position={card.position}
              title={card.title}
              categories={card.categories}
              completedLessons={card.completedLessons}
              totalLessons={card.totalLessons}
              status={card.status}
              showPosition={false}
              selected={id === selectedId}
              onSelect={() => onSelect(id)}
            />
          </li>
        );
      })}
    </ol>
  );
}
