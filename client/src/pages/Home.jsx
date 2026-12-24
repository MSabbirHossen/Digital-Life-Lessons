import { useState } from "react";
import { Link } from "react-router-dom";
import { LessonGrid, LessonGridSkeleton } from "../components/LessonGrid";
import { Avatar } from "../components/ui/Avatar";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { useTitle } from "../hooks/useTitle";
import { plural } from "../lib/format";
import { EMOTIONAL_TONES, toneClass } from "../lib/lessons";

/** A real lesson in the chosen tone. The whole section takes its colour. */
const ToneHero = () => {
  const { user } = useAuth();
  // Seven tones, seven days: each day of the week opens on its own.
  const [tone, setTone] = useState(
    () => EMOTIONAL_TONES[new Date().getDay() % EMOTIONAL_TONES.length],
  );
  const { data, loading, error } = useApi("/lessons/public", {
    tone,
    accessLevel: "Free",
    sort: "mostSaved",
    limit: 1,
  });
  const lesson = data?.lessons[0];

  return (
    <section
      className={`on-tone ${toneClass(tone)} text-pen transition-colors duration-500`}
    >
      <div className="mx-auto grid max-w-page gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-16 lg:py-20">
        <div>
          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Someone already learned this the hard way
          </h1>
          <p className="mt-5 max-w-md text-lg sm:text-xl">
            Read short, true lessons from other people’s lives. Write down your
            own before you forget them.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/lessons" className="btn btn-pen">
              Browse lessons
            </Link>
            <Link
              to={user ? "/dashboard/add-lesson" : "/register"}
              className="btn border-2 border-pen hover:bg-pen/10"
            >
              Write a lesson
            </Link>
          </div>
        </div>

        <div>
          <fieldset>
            <legend className="mb-3 text-lg font-semibold">
              What are you in the mood for?
            </legend>
            <div className="flex flex-wrap gap-2">
              {EMOTIONAL_TONES.map((option) => (
                <label
                  key={option}
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border-2 border-pen px-3 font-semibold hover:bg-pen/10 has-[:checked]:bg-pen has-[:checked]:text-[#fff] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-pen"
                >
                  <input
                    type="radio"
                    name="tone"
                    className="sr-only"
                    checked={tone === option}
                    onChange={() => setTone(option)}
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>

          <div
            aria-live="polite"
            aria-busy={loading}
            className="mt-5 flex min-h-[19rem] flex-col rounded-xl bg-[#fff] p-6 sm:p-8"
          >
            {lesson ? (
              <div className={`flex flex-1 flex-col ${loading ? "opacity-50" : ""}`}>
                <h2 className="line-clamp-3 break-words font-serif pb-1 text-2xl font-semibold leading-snug sm:text-3xl sm:leading-snug">
                  {lesson.title}
                </h2>
                <p className="mt-3 line-clamp-4 break-words font-serif text-lg leading-relaxed text-pen/80">
                  {lesson.description}
                </p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                  <span className="flex min-w-0 items-center gap-2.5 font-semibold">
                    <Avatar
                      name={lesson.userId?.name}
                      photoURL={lesson.userId?.photoURL}
                    />
                    <span className="truncate">
                      {lesson.userId?.name || "Former member"}
                    </span>
                  </span>
                  <Link
                    to={`/lessons/${lesson._id}`}
                    className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                  >
                    Read this lesson
                  </Link>
                </div>
              </div>
            ) : loading ? (
              <div className="animate-pulse space-y-4">
                <div className="h-8 w-4/5 rounded bg-pen/10" />
                <div className="h-5 rounded bg-pen/10" />
                <div className="h-5 w-3/5 rounded bg-pen/10" />
              </div>
            ) : (
              <div className="my-auto">
                <h2 className="font-serif text-2xl font-semibold">
                  {error
                    ? "This lesson did not load"
                    : `Nobody has shared a ${tone.toLowerCase()} lesson yet`}
                </h2>
                <p className="mt-2">
                  {error
                    ? "Check your connection, then pick a tone again."
                    : "Yours could be the first one people find here."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

const Section = ({ title, action, children }) => (
  <section className="mx-auto max-w-page px-4 pt-14 sm:px-6 sm:pt-20">
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

const Featured = () => {
  const { data, loading, error } = useApi("/lessons/featured", { limit: 6 });
  if (error || data?.lessons.length === 0) return null;
  return (
    <Section
      title="Picked by our editors"
      action={
        <Link to="/lessons" className="link">
          See all lessons
        </Link>
      }
    >
      {data ? (
        <LessonGrid lessons={data.lessons} dimmed={loading} />
      ) : (
        <LessonGridSkeleton count={3} />
      )}
    </Section>
  );
};

const MostSaved = () => {
  const { data } = useApi("/lessons/top-saved");
  if (!data?.lessons.length) return null;
  return (
    <Section title="Lessons people keep">
      <ol className="overflow-hidden rounded-xl bg-surface">
        {data.lessons.map((lesson) => (
          <li
            key={lesson._id}
            className="relative flex items-stretch border-b border-line last:border-0 hover:bg-sunken"
          >
            <span
              aria-hidden="true"
              className={`w-3 shrink-0 ${toneClass(lesson.emotionalTone)}`}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <Link
                to={`/lessons/${lesson._id}`}
                className="break-words font-serif text-xl font-semibold after:absolute after:inset-0"
              >
                {lesson.title}
              </Link>
              <span className="shrink-0 text-muted">
                Saved by {plural(lesson.favoritesCount, "person", "people")}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
};

const Contributors = () => {
  const { data } = useApi("/lessons/top-contributors-week");
  if (!data?.contributors.length) return null;
  return (
    <Section title="Writing the most this week">
      <ul className="flex flex-wrap gap-x-10 gap-y-5">
        {data.contributors.map((person) => (
          <li key={person._id}>
            <Link
              to={`/profile/${person._id}`}
              className="group flex items-center gap-3"
            >
              <Avatar name={person.name} photoURL={person.photoURL} size="md" />
              <span>
                <span className="block font-semibold group-hover:underline">
                  {person.name}
                </span>
                <span className="text-muted">
                  {plural(person.lessonCount, "lesson")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
};

const Home = () => {
  useTitle();
  return (
    <>
      <ToneHero />
      <Featured />
      <MostSaved />
      <Contributors />
    </>
  );
};

export default Home;
