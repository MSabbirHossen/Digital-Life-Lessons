import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LessonGrid, LessonGridSkeleton } from "../components/LessonGrid";
import { Field, SelectField } from "../components/ui/Field";
import {
  EmptyState,
  ErrorState,
  PageHeading,
  Pagination,
} from "../components/ui/States";
import { useApi } from "../hooks/useApi";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useTitle } from "../hooks/useTitle";
import { Page } from "../layouts/SiteLayout";
import { plural } from "../lib/format";
import { EMOTIONAL_TONES, LESSON_CATEGORIES } from "../lib/lessons";

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "mostSaved", label: "Most saved" },
  { value: "mostLiked", label: "Most liked" },
];

const oneOf = (value, options) => (options.includes(value) ? value : "");

const PublicLessons = () => {
  useTitle("Browse lessons");
  // Filters live in the address, so they survive Back and can be shared.
  const [params, setParams] = useSearchParams();
  const filters = {
    search: params.get("search") || "",
    category: oneOf(params.get("category"), LESSON_CATEGORIES),
    tone: oneOf(params.get("tone"), EMOTIONAL_TONES),
    sort: oneOf(params.get("sort"), SORTS.map((s) => s.value)) || "newest",
    page: Math.max(Number.parseInt(params.get("page"), 10) || 1, 1),
  };

  const update = (changes) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (!("page" in changes)) next.delete("page");
        for (const [name, value] of Object.entries(changes)) {
          if (value) next.set(name, value);
          else next.delete(name);
        }
        return next;
      },
      { replace: !("page" in changes) },
    );

  const [searchText, setSearchText] = useState(filters.search);
  const search = useDebouncedValue(searchText.trim());
  useEffect(() => {
    if (search !== (params.get("search") || "")) update({ search });
    // Runs only when typing settles; other changes to the address are not ours.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const { data, loading, error, reload } = useApi("/lessons/public", {
    ...filters,
    limit: 12,
  });
  const isFiltered = filters.search || filters.category || filters.tone;

  const clear = () => {
    setSearchText("");
    setParams({});
  };

  return (
    <Page>
      <PageHeading title="Browse lessons" />

      <form
        role="search"
        onSubmit={(event) => event.preventDefault()}
        className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]"
      >
        <Field
          label="Search"
          type="search"
          maxLength={80}
          placeholder="Money, friendship, first job"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <SelectField
          label="Topic"
          placeholder="All topics"
          options={LESSON_CATEGORIES}
          value={filters.category}
          onChange={(event) => update({ category: event.target.value })}
        />
        <SelectField
          label="Tone"
          placeholder="All tones"
          options={EMOTIONAL_TONES}
          value={filters.tone}
          onChange={(event) => update({ tone: event.target.value })}
        />
        <SelectField
          label="Order"
          options={SORTS}
          value={filters.sort}
          onChange={(event) => update({ sort: event.target.value })}
        />
      </form>

      <p aria-live="polite" className="mb-4 min-h-6 text-muted">
        {data && !loading && plural(data.pagination.total, "lesson")}
      </p>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <LessonGridSkeleton />
      ) : data.lessons.length === 0 ? (
        <EmptyState
          title="No lessons match"
          action={
            isFiltered && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={clear}
              >
                Clear search and filters
              </button>
            )
          }
        >
          {isFiltered
            ? "Try a shorter search, or remove a filter."
            : "No one has published a lesson yet."}
        </EmptyState>
      ) : (
        <>
          <LessonGrid
            lessons={data.lessons}
            dimmed={loading}
            headingLevel="h2"
          />
          <Pagination
            pagination={data.pagination}
            onChange={(page) => {
              update({ page: String(page) });
              window.scrollTo(0, 0);
            }}
          />
        </>
      )}
    </Page>
  );
};

export default PublicLessons;
