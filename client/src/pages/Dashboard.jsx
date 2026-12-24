import { Link } from "react-router-dom";
import { LessonRow } from "../components/LessonRow";
import { EmptyState, ErrorState, PageLoader } from "../components/ui/States";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { useTitle } from "../hooks/useTitle";
import { plural } from "../lib/format";

const Dashboard = () => {
  useTitle("Dashboard");
  const { user } = useAuth();
  const { data, error, reload } = useApi("/lessons/user/my-lessons", {
    limit: 5,
  });

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Hello, {user.name.split(" ")[0]}
      </h1>
      <p className="mt-2 text-lg text-muted">
        You have written{" "}
        {plural(data?.pagination.total ?? user.lessonsCreated, "lesson")} and
        saved {user.lessonsSaved} from others.
      </p>
      <Link to="/dashboard/add-lesson" className="btn btn-primary mt-6">
        Write a lesson
      </Link>

      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-2xl font-bold">Your latest lessons</h2>
          {data?.pagination.total > 5 && (
            <Link to="/dashboard/my-lessons" className="link">
              See all
            </Link>
          )}
        </div>
        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data ? (
          <PageLoader />
        ) : data.lessons.length === 0 ? (
          <EmptyState title="Your first lesson goes here">
            Start with something you wish you had known a year ago. A few honest
            sentences are enough.
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {data.lessons.map((lesson) => (
              <LessonRow
                key={lesson._id}
                lesson={lesson}
                details={[
                  lesson.visibility === "Private" && "Only you",
                  plural(lesson.views, "view"),
                  plural(lesson.likesCount, "like"),
                  plural(lesson.favoritesCount, "save"),
                ]}
              />
            ))}
          </ul>
        )}
      </section>

      {!user.isPremium && (
        <section className="on-tone mt-12 rounded-xl bg-tone-thoughtful p-6 text-pen sm:p-8">
          <h2 className="text-2xl font-bold">Read the premium lessons too</h2>
          <p className="mt-2 max-w-prose">
            One payment opens every premium lesson and lets you publish your
            own.
          </p>
          <Link to="/pricing" className="btn btn-pen mt-5">
            See Premium
          </Link>
        </section>
      )}
    </>
  );
};

export default Dashboard;
