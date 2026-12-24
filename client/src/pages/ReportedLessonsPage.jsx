import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { SelectField } from "../components/ui/Field";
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
import { formatDate } from "../lib/format";
import api, { errorMessage } from "../services/api";

const ReportedLessonsPage = () => {
  useTitle("Reports");
  const [filters, setFilters] = useState({ page: 1, status: "Pending" });
  const { data, error, reload } = useApi("/lessons/admin/reports/all", filters);
  const deleteLesson = useDeleteLesson(reload);

  const resolve = async (report) => {
    try {
      await api.post(`/lessons/admin/reports/${report._id}/resolve`);
      toast.success("Report closed. The lesson stays up.");
      reload();
    } catch (failure) {
      toast.error(errorMessage(failure));
    }
  };

  return (
    <>
      <PageHeading
        title="Reports"
        action={
          <SelectField
            label="Show reports"
            hideLabel
            options={[
              { value: "Pending", label: "Waiting for review" },
              { value: "Reviewed", label: "Closed" },
            ]}
            value={filters.status}
            onChange={(event) =>
              setFilters({ page: 1, status: event.target.value })
            }
          />
        }
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <PageLoader />
      ) : data.reports.length === 0 ? (
        <EmptyState
          title={
            filters.status === "Pending"
              ? "No reports to review"
              : "No closed reports"
          }
        />
      ) : (
        <ul className="space-y-3">
          {data.reports.map((report) => (
            <li key={report._id} className="panel">
              <p className="font-semibold text-danger">{report.reason}</p>
              {report.lessonId ? (
                <Link
                  to={`/lessons/${report.lessonId._id}`}
                  className="mt-1 inline-block break-words font-serif text-xl font-semibold hover:underline"
                >
                  {report.lessonId.title}
                </Link>
              ) : (
                <p className="mt-1 text-muted">This lesson was deleted.</p>
              )}
              {report.description && (
                <p className="mt-3 whitespace-pre-wrap break-words">
                  {report.description}
                </p>
              )}
              <p className="mt-3 text-sm text-muted">
                Reported by {report.reporterUserId?.name || "a former member"},{" "}
                {formatDate(report.createdAt)}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {report.status === "Pending" && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => resolve(report)}
                  >
                    Keep lesson, close report
                  </button>
                )}
                {report.lessonId && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => deleteLesson(report.lessonId)}
                  >
                    Delete lesson
                  </button>
                )}
              </div>
            </li>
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

export default ReportedLessonsPage;
