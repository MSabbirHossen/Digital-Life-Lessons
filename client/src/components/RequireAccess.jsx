import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { loginPath } from "../lib/redirect";
import { PageLoader } from "./ui/States";

/** Shown when Firebase knows the person but our server could not load them. */
const SyncFailed = () => {
  const { syncError, retrySync, signOut } = useAuth();
  return (
    <div role="alert" className="mx-auto max-w-page px-4 py-20 sm:px-6">
      <h1 className="text-3xl font-bold">We could not load your account</h1>
      <p className="mt-3 max-w-prose text-muted">{syncError}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn btn-primary" onClick={retrySync}>
          Try again
        </button>
        <button type="button" className="btn btn-secondary" onClick={signOut}>
          Sign out
        </button>
      </div>
    </div>
  );
};

const ALLOWED = {
  member: () => true,
  staff: (auth) => auth.isStaff,
  admin: (auth) => auth.isAdmin,
};

export const RequireAccess = ({ level = "member" }) => {
  const auth = useAuth();
  const { pathname, search } = useLocation();

  if (auth.loading) return <PageLoader />;
  if (auth.syncError) return <SyncFailed />;
  if (!auth.user) {
    return <Navigate to={loginPath(pathname + search)} replace />;
  }
  if (!ALLOWED[level](auth)) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
};
