import { useState } from "react";
import { toast } from "react-toastify";
import { LessonRow } from "../components/LessonRow";
import { Field, SelectField } from "../components/ui/Field";
import {
  EmptyState,
  ErrorState,
  PageHeading,
  PageLoader,
  Pagination,
} from "../components/ui/States";
import { useApi } from "../hooks/useApi";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useDeleteLesson } from "../hooks/useDeleteLesson";
import { useTitle } from "../hooks/useTitle";
import { plural } from "../lib/format";
import api, { errorMessage } from "../services/api";

const ManageLessonsPage = () => {
  useTitle("All lessons");
  const [filters, setFilters] = useState({
    page: 1,
    visibility: "",
    accessLevel: "",
    featured: "",
  });
  const [searchText, setSearchText] = useState("");
  const search = useDebouncedValue(searchText.trim());
  const { data, error, reload, setData } = useApi("/lessons/admin/all", {
    ...filters,
    search,
  });
  const deleteLesson = useDeleteLesson(reload);
  const change = (name) => (event) =>
    setFilters({ ...filters, page: 1, [name]: event.target.value });

  const toggleFeatured = async (lesson) => {
    try {
      const response = await api.patch(`/lessons/admin/${lesson._id}/featured`, {
        isFeatured: !lesson.isFeatured,
      });
      const { isFeatured } = response.data;
      setData((current) => ({
        ...current,
        lessons: current.lessons.map((item) =>
          item._id === lesson._id ? { ...item, isFeatured } : item,
        ),
      }));
      toast.success(isFeatured ? "Now on the home page." : "Off the home page.");
    } catch (failure) {
      toast.error(errorMessage(failure));
    }
  };

  return (
    <>
      <PageHeading title="All lessons" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Field
          label="Search titles"
          type="search"
          value={searchText}
          onChange={(event) => {
            setSearchText(event.target.value);
            setFilters({ ...filters, page: 1 });
          }}
        />
        <SelectField
          label="Visible to"
          placeholder="Any"
          options={[
            { value: "Public", label: "Everyone" },
            { value: "Private", label: "Only the author" },
          ]}
          value={filters.visibility}
          onChange={change("visibility")}
        />
        <SelectField
          label="Access"
          placeholder="Any"
          options={["Free", "Premium"]}
          value={filters.accessLevel}
          onChange={change("accessLevel")}
        />
        <SelectField
          label="Home page"
          placeholder="Any"
          options={[
            { value: "true", label: "Featured" },
            { value: "false", label: "Not featured" },
          ]}
          value={filters.featured}
          onChange={change("featured")}
        />
      </div>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <PageLoader />
      ) : data.lessons.length === 0 ? (
        <EmptyState title="No lessons match">
          Try a shorter search, or remove a filter.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {data.lessons.map((lesson) => (
            <LessonRow
              key={lesson._id}
              lesson={lesson}
              details={[
                `By ${lesson.userId?.name || "former member"}`,
                lesson.category,
                lesson.visibility === "Private" && "Private",
                lesson.accessLevel === "Premium" && "Premium",
                plural(lesson.views, "view"),
              ]}
            >
              {(lesson.visibility === "Public" || lesson.isFeatured) && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => toggleFeatured(lesson)}
                >
                  {lesson.isFeatured ? "Remove from home page" : "Feature"}
                </button>
              )}
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => deleteLesson(lesson)}
              >
                Delete
              </button>
            </LessonRow>
          ))}
        </ul>
      )}
      <Pagination
        pagination={data?.pagination}
        onChange={(page) => setFilters({ ...filters, page })}
      />
    </>
  );
};

export default ManageLessonsPage;
