import { useState } from "react";
import { Link } from "react-router-dom";
import { LessonRow } from "../components/LessonRow";
import {
  EmptyState,
  ErrorState,
  PageHeading,
  PageLoader,
  Pagination,
} from "../components/ui/States";
import { useApi } from "../hooks/useApi";
import { useDeleteLesson } from "../hooks/useDeleteLesson";
import { useTitle } from "../hooks/useTitle";
import { plural } from "../lib/format";

const MyLessonsPage = () => {
  useTitle("My lessons");
  const [page, setPage] = useState(1);
  const { data, error, reload } = useApi("/lessons/user/my-lessons", { page });
  const deleteLesson = useDeleteLesson(() => {
    if (data.lessons.length === 1 && page > 1) setPage(page - 1);
    else reload();
  });
  const write = (
    <Link to="/dashboard/add-lesson" className="btn btn-primary">
      Write a lesson
    </Link>
  );

  return (
    <>
      <PageHeading
        title="My lessons"
        action={data?.lessons.length ? write : null}
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <PageLoader />
      ) : data.lessons.length === 0 ? (
        <EmptyState title="You have not written a lesson yet" action={write}>
          Start with something you wish you had known a year ago.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {data.lessons.map((lesson) => (
            <LessonRow
              key={lesson._id}
              lesson={lesson}
              details={[
                lesson.visibility === "Private" && "Only you",
                lesson.accessLevel === "Premium" && "Premium",
                plural(lesson.views, "view"),
                plural(lesson.likesCount, "like"),
                plural(lesson.favoritesCount, "save"),
              ]}
            >
              <Link
                to={`/dashboard/update-lesson/${lesson._id}`}
                className="btn btn-secondary btn-sm"
              >
                Edit
              </Link>
              <button
                type="button"
                onClick={() => deleteLesson(lesson)}
                className="btn btn-danger btn-sm"
              >
                Delete
              </button>
            </LessonRow>
          ))}
        </ul>
      )}
      <Pagination pagination={data?.pagination} onChange={setPage} />
    </>
  );
};

export default MyLessonsPage;
