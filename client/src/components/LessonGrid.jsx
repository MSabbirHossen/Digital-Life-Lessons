import { LessonCard } from "./LessonCard";

const gridClass = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";

export const LessonGrid = ({ lessons, dimmed = false, ...cardProps }) => (
  <ul className={`${gridClass} ${dimmed ? "opacity-60" : ""}`}>
    {lessons.map((lesson) => (
      // Remount when the server's like or save state changes (e.g. sign-in).
      <li
        key={`${lesson._id} ${lesson.isLiked} ${lesson.isFavorited}`}
        className="min-w-0"
      >
        <LessonCard lesson={lesson} {...cardProps} />
      </li>
    ))}
  </ul>
);

export const LessonGridSkeleton = ({ count = 6 }) => (
  <div role="status" className={gridClass}>
    <span className="sr-only">Loading lessons</span>
    {Array.from({ length: count }, (_, index) => (
      <div
        key={index}
        className="h-96 animate-pulse overflow-hidden rounded-xl bg-surface"
      >
        <div className="h-44 bg-sunken" />
      </div>
    ))}
  </div>
);
