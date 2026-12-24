import { Link } from "react-router-dom";
import { useTitle } from "../hooks/useTitle";
import { Page } from "../layouts/SiteLayout";

const NotFound = () => {
  useTitle("Page not found");
  return (
    <Page>
      <h1 className="text-4xl font-bold tracking-tight">
        There is no page at this address
      </h1>
      <p className="mt-3 max-w-prose text-lg text-muted">
        The link may be old, or part of it may be missing.
      </p>
      <Link to="/lessons" className="btn btn-primary mt-7">
        Browse lessons
      </Link>
    </Page>
  );
};

export default NotFound;
