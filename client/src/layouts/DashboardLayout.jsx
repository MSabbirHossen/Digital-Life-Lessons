import { Suspense, useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { PageLoader } from "../components/ui/States";
import { useAuth } from "../context/AuthContext";
import { Page } from "./SiteLayout";

const VerifyEmailNotice = () => {
  const { user, emailVerified, resendVerification } = useAuth();
  const [sent, setSent] = useState(false);
  if (emailVerified) return null;

  const resend = async () => {
    try {
      await resendVerification();
      setSent(true);
    } catch {
      toast.error("The email could not be sent. Wait a minute and try again.");
    }
  };

  return (
    <div className="on-tone mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-tone-inspiring p-4 text-pen">
      <p>
        {sent
          ? `Sent. Check the inbox and spam folder of ${user.email}.`
          : `Confirm your email address with the link we sent to ${user.email}.`}
      </p>
      {!sent && (
        <button type="button" onClick={resend} className="btn btn-pen btn-sm">
          Send it again
        </button>
      )}
    </div>
  );
};

const linkClass = ({ isActive }) =>
  `flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 font-semibold ${
    isActive ? "bg-action text-on-action" : "hover:bg-sunken"
  }`;

export const DashboardLayout = () => {
  const { isStaff, isAdmin } = useAuth();
  const { pathname } = useLocation();
  const nav = useRef(null);

  // On small screens the tabs scroll sideways; keep the current one in view.
  useEffect(() => {
    const current = nav.current.querySelector("[aria-current=page]");
    if (current) {
      const box = current.getBoundingClientRect();
      nav.current.scrollLeft +=
        box.left - (window.innerWidth - box.width) / 2;
    }
  }, [pathname, isAdmin]);

  const links = [
    ["/dashboard", "Overview"],
    ["/dashboard/my-lessons", "My lessons"],
    ["/dashboard/my-favorites", "Saved"],
    ["/dashboard/profile", "Profile"],
    ...(isStaff
      ? [
          ["/dashboard/admin/reported-lessons", "Reports"],
          ["/dashboard/admin/manage-lessons", "All lessons"],
        ]
      : []),
    ...(isAdmin
      ? [
          ["/dashboard/admin/manage-users", "Members"],
          ["/dashboard/admin", "Site overview"],
        ]
      : []),
  ];

  return (
    <Page className="lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
      <nav
        ref={nav}
        aria-label="Dashboard"
        className="-mx-4 mb-8 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:mb-0 lg:overflow-visible lg:px-0"
      >
        <ul className="flex gap-1 lg:sticky lg:top-24 lg:flex-col">
          {links.map(([to, label]) => (
            <li key={to}>
              <NavLink to={to} end className={linkClass}>
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0">
        <VerifyEmailNotice />
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </div>
    </Page>
  );
};
