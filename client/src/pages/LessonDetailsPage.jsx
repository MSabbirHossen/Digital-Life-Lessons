import { useState } from "react";
import {
  FaBookmark,
  FaHeart,
  FaPrint,
  FaRegBookmark,
  FaRegHeart,
} from "react-icons/fa6";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Comments } from "../components/Comments";
import { LessonGrid } from "../components/LessonGrid";
import { PremiumBadge } from "../components/PremiumBadge";
import { ReportDialog } from "../components/ReportDialog";
import { ShareButton } from "../components/ShareButton";
import { Avatar } from "../components/ui/Avatar";
import { useConfirm } from "../components/ui/Confirm";
import { EmptyState, ErrorState, PageLoader } from "../components/ui/States";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { useLessonActions } from "../hooks/useLessonActions";
import { useTitle } from "../hooks/useTitle";
import { Page } from "../layouts/SiteLayout";
import { formatDate, plural } from "../lib/format";
import { toneClass } from "../lib/lessons";
import api, { errorMessage } from "../services/api";

const Actions = ({ lesson }) => {
  const { user, isAdmin, isStaff } = useAuth();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [reporting, setReporting] = useState(false);
  const { liked, likes, saved, toggleLike, toggleSave } =
    useLessonActions(lesson);
  const isOwner = Boolean(user) && user._id === lesson.userId?._id;

  const remove = async () => {
    const ok = await confirm({
      title: "Delete this lesson?",
      body: "The lesson and its comments will be gone for good.",
      action: "Delete lesson",
    });
    if (!ok) return;
    try {
      await api.delete(`/lessons/${lesson._id}`);
      toast.success("Lesson deleted.");
      navigate(isOwner ? "/dashboard/my-lessons" : "/lessons");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <div className="no-print mt-10 flex flex-wrap gap-3 border-t border-line pt-6">
      {!lesson.isLocked && (
        <>
          <button
            type="button"
            onClick={toggleLike}
            aria-pressed={liked}
            className="btn btn-secondary"
          >
            {liked ? <FaHeart className="text-danger" /> : <FaRegHeart />}
            Like
            <span className="font-normal">{likes}</span>
          </button>
          <button
            type="button"
            onClick={toggleSave}
            aria-pressed={saved}
            className="btn btn-secondary"
          >
            {saved ? <FaBookmark className="text-action" /> : <FaRegBookmark />}
            {saved ? "Saved" : "Save"}
          </button>
        </>
      )}
      <ShareButton title={lesson.title} />
      {!lesson.isLocked && (
        <button
          type="button"
          onClick={() => window.print()}
          className="btn btn-secondary"
        >
          <FaPrint aria-hidden="true" />
          Print or save as PDF
        </button>
      )}
      {(isOwner || isAdmin) && (
        <Link
          to={`/dashboard/update-lesson/${lesson._id}`}
          className="btn btn-secondary"
        >
          Edit
        </Link>
      )}
      {(isOwner || isStaff) && (
        <button type="button" onClick={remove} className="btn btn-danger">
          Delete
        </button>
      )}
      {user && !isOwner && !lesson.isLocked && (
        <button
          type="button"
          onClick={() => setReporting(true)}
          className="btn text-muted hover:text-ink hover:underline"
        >
          Report
        </button>
      )}
      {reporting && (
        <ReportDialog
          lessonId={lesson._id}
          onClose={() => setReporting(false)}
        />
      )}
    </div>
  );
};

const Similar = ({ lessonId }) => {
  const { data } = useApi(`/lessons/${lessonId}/similar`);
  if (!data?.lessons.length) return null;
  return (
    <section className="no-print mt-16">
      <h2 className="mb-5 text-2xl font-bold">More like this</h2>
      <LessonGrid lessons={data.lessons} />
    </section>
  );
};

const LessonDetailsPage = () => {
  const { id } = useParams();
  const { data, error, reload } = useApi(`/lessons/${id}`);
  const lesson = data?.lesson;
  useTitle(lesson?.title);

  if (error) {
    const isMissing = [400, 404].includes(error.response?.status);
    return (
      <Page>
        {isMissing ? (
          <EmptyState
            title="This lesson is not available"
            action={
              <Link to="/lessons" className="btn btn-primary">
                Browse lessons
              </Link>
            }
          >
            It may have been deleted, or its author made it private.
          </EmptyState>
        ) : (
          <ErrorState error={error} onRetry={reload} />
        )}
      </Page>
    );
  }
  if (!lesson) return <PageLoader />;

  const author = lesson.userId;
  const wasEdited =
    new Date(lesson.updatedAt) - new Date(lesson.createdAt) > 60_000;

  return (
    <article>
      <header
        className={`on-tone ${toneClass(lesson.emotionalTone)} text-pen`}
      >
        <div className="mx-auto max-w-reading px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold">
            <Link
              to={`/lessons?tone=${lesson.emotionalTone}`}
              className="underline underline-offset-4"
            >
              {lesson.emotionalTone}
            </Link>
            <Link
              to={`/lessons?category=${encodeURIComponent(lesson.category)}`}
              className="underline underline-offset-4"
            >
              {lesson.category}
            </Link>
            {lesson.accessLevel === "Premium" && (
              <PremiumBadge locked={lesson.isLocked} />
            )}
            {lesson.visibility === "Private" && <span>Only you can see this</span>}
          </div>
          <h1 className="break-words font-serif text-3xl font-bold leading-tight sm:text-5xl sm:leading-[1.12]">
            {lesson.title}
          </h1>
          <div className="mt-8 flex items-center gap-3">
            <Avatar name={author?.name} photoURL={author?.photoURL} size="md" />
            <div>
              {author ? (
                <Link
                  to={`/profile/${author._id}`}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {author.name}
                </Link>
              ) : (
                <span className="font-semibold">Former member</span>
              )}
              <p className="text-sm">
                {formatDate(lesson.createdAt)}
                {wasEdited && `, edited ${formatDate(lesson.updatedAt)}`}
                {`, ${plural(lesson.views, "view")}`}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-reading px-4 pt-10 sm:px-6 sm:pt-12">
        {lesson.imageURL && (
          <img
            src={lesson.imageURL}
            alt=""
            className="mb-10 max-h-[28rem] w-full rounded-xl bg-sunken object-cover"
          />
        )}
        {lesson.isLocked ? (
          <div className="panel">
            <h2 className="text-2xl font-bold">
              This lesson is for Premium members
            </h2>
            <p className="mt-2 text-muted">
              Pay once and read every premium lesson, for as long as the site
              runs.
            </p>
            <Link to="/pricing" className="btn btn-primary mt-5">
              See what Premium includes
            </Link>
          </div>
        ) : (
          <p className="whitespace-pre-wrap break-words font-serif text-lg leading-[1.75] sm:text-xl sm:leading-[1.75]">
            {lesson.description}
          </p>
        )}
        <Actions
          key={`${lesson._id} ${lesson.isLiked} ${lesson.isFavorited}`}
          lesson={lesson}
        />
        {!lesson.isLocked && <Comments key={lesson._id} lessonId={lesson._id} />}
      </div>
      <div className="mx-auto max-w-page px-4 sm:px-6">
        <Similar lessonId={lesson._id} />
      </div>
    </article>
  );
};

export default LessonDetailsPage;
