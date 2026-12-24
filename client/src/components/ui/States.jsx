import { errorMessage } from "../../services/api";

export const PageLoader = () => (
  <div role="status" className="flex min-h-[50vh] items-center justify-center">
    <span className="h-9 w-9 animate-spin rounded-full border-4 border-line border-t-action" />
    <span className="sr-only">Loading</span>
  </div>
);

export const EmptyState = ({ title, children, action }) => (
  <div className="rounded-xl border-2 border-dashed border-line px-6 py-12">
    <h2 className="text-xl font-bold">{title}</h2>
    {children && <p className="mt-2 max-w-prose text-muted">{children}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState = ({ error, onRetry }) => (
  <div role="alert" className="rounded-xl border-2 border-danger/50 px-6 py-8">
    <h2 className="text-xl font-bold">This did not load</h2>
    <p className="mt-2 max-w-prose text-muted">{errorMessage(error)}</p>
    {onRetry && (
      <button
        type="button"
        className="btn btn-secondary mt-5"
        onClick={onRetry}
      >
        Try again
      </button>
    )}
  </div>
);

export const Pagination = ({ pagination, onChange }) => {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages } = pagination;
  return (
    <nav
      aria-label="Pages"
      className="mt-10 flex items-center justify-between gap-3 sm:justify-start"
    >
      <button
        type="button"
        className="btn btn-secondary"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <span className="text-muted">
        Page {page} of {pages}
      </span>
      <button
        type="button"
        className="btn btn-secondary"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </nav>
  );
};

export const PageHeading = ({ title, children, action }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      {children && (
        <p className="mt-2 max-w-prose text-lg text-muted">{children}</p>
      )}
    </div>
    {action}
  </div>
);
