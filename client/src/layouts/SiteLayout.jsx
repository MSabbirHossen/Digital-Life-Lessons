import { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import { PageLoader } from "../components/ui/States";

export const SiteLayout = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="btn btn-primary fixed left-4 top-2 z-50 -translate-y-20 focus:translate-y-0"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {/* Keyed so that leaving a broken page also clears its error. */}
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
};

/** Standard page width and spacing. */
export const Page = ({ children, className = "" }) => (
  <div
    className={`mx-auto w-full max-w-page px-4 py-10 sm:px-6 sm:py-14 ${className}`}
  >
    {children}
  </div>
);
