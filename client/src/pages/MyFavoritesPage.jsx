import { useState } from "react";
import { Link } from "react-router-dom";
import { LessonGrid, LessonGridSkeleton } from "../components/LessonGrid";
import { SelectField } from "../components/ui/Field";
import {
  EmptyState,
  ErrorState,
  PageHeading,
  Pagination,
} from "../components/ui/States";
import { useApi } from "../hooks/useApi";
import { useTitle } from "../hooks/useTitle";
import { EMOTIONAL_TONES, LESSON_CATEGORIES } from "../lib/lessons";

const MyFavoritesPage = () => {
  useTitle("Saved lessons");
  const [filters, setFilters] = useState({ page: 1, category: "", tone: "" });
  const { data, loading, error, reload } = useApi(
    "/lessons/favorites/my-favorites",
    filters,
  );
  const change = (name) => (event) =>
    setFilters({ ...filters, page: 1, [name]: event.target.value });
  const isFiltered = filters.category || filters.tone;
  const isEmpty = data?.lessons.length === 0;

  return (
    <>
      <PageHeading title="Saved lessons" />
      {(isFiltered || (data && !isEmpty)) && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Topic"
            placeholder="All topics"
            options={LESSON_CATEGORIES}
            value={filters.category}
            onChange={change("category")}
          />
          <SelectField
            label="Tone"
            placeholder="All tones"
            options={EMOTIONAL_TONES}
            value={filters.tone}
            onChange={change("tone")}
          />
        </div>
      )}
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <LessonGridSkeleton count={3} />
      ) : isEmpty ? (
        <EmptyState
          title={isFiltered ? "Nothing saved matches" : "Nothing saved yet"}
          action={
            !isFiltered && (
              <Link to="/lessons" className="btn btn-primary">
                Browse lessons
              </Link>
            )
          }
        >
          {isFiltered
            ? "Choose another topic or tone."
            : "Use the bookmark on any lesson to keep it here."}
        </EmptyState>
      ) : (
        <LessonGrid
          lessons={data.lessons}
          dimmed={loading}
          headingLevel="h2"
          onSavedChange={reload}
        />
      )}
      <Pagination
        pagination={data?.pagination}
        onChange={(page) => setFilters({ ...filters, page })}
      />
    </>
  );
};

export default MyFavoritesPage;
