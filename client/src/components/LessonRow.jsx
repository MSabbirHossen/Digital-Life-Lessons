import { Link } from "react-router-dom";
import { formatDate } from "../lib/format";
import { toneClass } from "../lib/lessons";

/** Compact lesson line for management lists. Children are its actions. */
export const LessonRow = ({ lesson, details, children }) => (
  <li className="flex overflow-hidden rounded-xl bg-surface">
    <span
      aria-hidden="true"
      className={`w-3 shrink-0 ${toneClass(lesson.emotionalTone)}`}
    />
    <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <Link
          to={`/lessons/${lesson._id}`}
          className="break-words font-serif text-lg font-semibold hover:underline"
        >
          {lesson.title}
        </Link>
        <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">
          <span>{formatDate(lesson.createdAt)}</span>
          {details.filter(Boolean).map((detail) => (
            <span key={detail}>{detail}</span>
          ))}
        </p>
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
    </div>
  </li>
);
