import {
  FaBookmark,
  FaHeart,
  FaRegBookmark,
  FaRegHeart,
} from "react-icons/fa6";
import { Link } from "react-router-dom";
import { useLessonActions } from "../hooks/useLessonActions";
import { toneClass } from "../lib/lessons";
import { PremiumBadge } from "./PremiumBadge";
import { Avatar } from "./ui/Avatar";

const actionClass =
  "relative z-10 inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-2 hover:bg-sunken";

/**
 * The colour of the top panel is the lesson's tone. The title link stretches
 * over the whole card; the author, like and save controls sit above it.
 */
export const LessonCard = ({ lesson, onSavedChange, headingLevel = "h3" }) => {
  const Heading = headingLevel;
  const { liked, likes, saved, toggleLike, toggleSave } = useLessonActions(
    lesson,
    { onSavedChange },
  );
  const author = lesson.userId;

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-xl bg-surface focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-action">
      {lesson.imageURL && (
        <img
          src={lesson.imageURL}
          alt=""
          loading="lazy"
          className="h-36 w-full bg-sunken object-cover"
        />
      )}
      <div
        className={`${toneClass(lesson.emotionalTone)} flex flex-col p-5 text-pen ${lesson.imageURL ? "" : "min-h-44"}`}
      >
        <div className="mb-4 flex min-h-7 items-center justify-between gap-2 text-sm font-semibold">
          <span>{lesson.emotionalTone}</span>
          {lesson.accessLevel === "Premium" && (
            <PremiumBadge locked={lesson.isLocked} />
          )}
        </div>
        <Heading className="mt-auto font-serif text-2xl font-semibold leading-snug">
          <Link
            to={`/lessons/${lesson._id}`}
            className="line-clamp-4 break-words outline-none after:absolute after:inset-0 hover:underline hover:decoration-2 hover:underline-offset-4"
          >
            {lesson.title}
          </Link>
        </Heading>
      </div>

      <div className="flex flex-1 flex-col p-5 pb-3">
        <p className="line-clamp-3 break-words font-serif leading-relaxed text-muted">
          {lesson.isLocked
            ? "The full lesson is open to Premium members."
            : lesson.description}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-5">
          {author?._id ? (
            <Link
              to={`/profile/${author._id}`}
              className="relative z-10 flex min-h-11 min-w-0 items-center gap-2.5 text-sm font-semibold hover:underline"
            >
              <Avatar name={author.name} photoURL={author.photoURL} />
              <span className="truncate">{author.name}</span>
            </Link>
          ) : (
            <span className="text-sm text-muted">Former member</span>
          )}
          {!lesson.isLocked && (
            <div className="flex shrink-0">
              <button
                type="button"
                onClick={toggleLike}
                aria-pressed={liked}
                aria-label={`Like, ${likes} so far`}
                className={actionClass}
              >
                {liked ? <FaHeart className="text-danger" /> : <FaRegHeart />}
                <span className="text-sm">{likes}</span>
              </button>
              <button
                type="button"
                onClick={toggleSave}
                aria-pressed={saved}
                aria-label="Save"
                className={actionClass}
              >
                {saved ? (
                  <FaBookmark className="text-action" />
                ) : (
                  <FaRegBookmark />
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
