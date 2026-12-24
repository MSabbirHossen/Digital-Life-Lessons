import { useState } from "react";
import { FaGoogle } from "react-icons/fa6";
import { Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authErrorMessage } from "../lib/authErrors";
import { safeRedirect } from "../lib/redirect";
import { ErrorState, PageLoader } from "./ui/States";

/**
 * Shared frame for signing in and creating an account. Moving on is driven by
 * the account being ready, never by the button, so there is no gap in between.
 */
export const AuthForm = ({ title, submitLabel, onSubmit, children, footer }) => {
  const { user, loading, syncError, retrySync, signInWithGoogle } = useAuth();
  const [params] = useSearchParams();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={safeRedirect(params.get("redirect"))} replace />;
  if (loading && !busy) return <PageLoader />;

  const attempt = async (action) => {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (failure) {
      setError(authErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 sm:py-16">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">{title}</h1>
      {syncError && (
        <div className="mb-6">
          <ErrorState
            error={{ response: { data: { message: syncError } } }}
            onRetry={retrySync}
          />
        </div>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => attempt(signInWithGoogle)}
        className="btn btn-secondary w-full bg-surface"
      >
        <FaGoogle aria-hidden="true" />
        Continue with Google
      </button>
      <div className="my-6 flex items-center gap-4 text-muted">
        <span className="h-px flex-1 bg-line" />
        or use your email
        <span className="h-px flex-1 bg-line" />
      </div>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          attempt(() => onSubmit(new FormData(event.currentTarget)));
        }}
      >
        {children}
        {error && (
          <p role="alert" className="font-semibold text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? "One moment" : submitLabel}
        </button>
      </form>
      <div className="mt-7">{footer}</div>
    </div>
  );
};
