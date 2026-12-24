import { useEffect, useRef, useState } from "react";
import { FaBars, FaXmark } from "react-icons/fa6";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ThemeToggle } from "./ThemeToggle";
import { Avatar } from "./ui/Avatar";

const navClass = ({ isActive }) =>
  `flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-sunken ${
    isActive ? "text-action underline decoration-2 underline-offset-8" : ""
  }`;

const Menu = ({ id, onSignOut, className }) => {
  const { user, isPremium, isStaff, isAdmin } = useAuth();
  const links = [
    ["/lessons", "Browse lessons"],
    ...(isPremium ? [] : [["/pricing", "Premium"]]),
    ...(user
      ? [
          ["/dashboard", "Dashboard"],
          ["/dashboard/my-lessons", "My lessons"],
          ["/dashboard/my-favorites", "Saved lessons"],
          ["/dashboard/profile", "Profile and settings"],
          ...(isStaff
            ? [["/dashboard/admin/reported-lessons", "Reports"]]
            : []),
          ...(isAdmin ? [["/dashboard/admin", "Site overview"]] : []),
        ]
      : []),
  ];

  return (
    <div id={id} className={className}>
      <ul>
        {links.map(([to, label]) => (
          <li key={to}>
            <NavLink to={to} end className={navClass}>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
      {user ? (
        <button
          type="button"
          onClick={onSignOut}
          className="mt-2 flex min-h-11 w-full items-center border-t border-line px-3 pt-2 font-semibold hover:underline"
        >
          Sign out
        </button>
      ) : (
        <div className="mt-3 grid gap-2 border-t border-line pt-4">
          <Link to="/register" className="btn btn-primary">
            Create account
          </Link>
          <Link to="/login" className="btn btn-secondary">
            Sign in
          </Link>
        </div>
      )}
    </div>
  );
};

export const Header = () => {
  const { user, loading, isPremium, signOut } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const ref = useRef(null);

  // The menu belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState(null);
  const here = pathname + search;
  const isOpen = openOn === here;
  const toggle = () => setOpenOn(isOpen ? null : here);

  useEffect(() => {
    if (!isOpen) return undefined;
    const close = (event) => {
      if (
        event.type === "keydown"
          ? event.key === "Escape"
          : !ref.current?.contains(event.target)
      ) {
        setOpenOn(null);
      }
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [isOpen]);

  const handleSignOut = async () => {
    setOpenOn(null);
    navigate("/");
    await signOut();
  };

  return (
    <header
      ref={ref}
      className="no-print sticky top-0 z-40 border-b border-line bg-surface"
    >
      <div className="mx-auto flex h-16 max-w-page items-center gap-2 px-4 sm:px-6">
        <Link
          to="/"
          className="mr-auto flex min-h-11 whitespace-nowrap items-center gap-2.5 font-serif text-lg font-bold sm:text-xl"
        >
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          Digital Life Lessons
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          <NavLink to="/lessons" end className={navClass}>
            Browse
          </NavLink>
          {!isPremium && (
            <NavLink to="/pricing" className={navClass}>
              Premium
            </NavLink>
          )}
          {user && (
            <NavLink to="/dashboard" end className={navClass}>
              Dashboard
            </NavLink>
          )}
        </nav>

        <ThemeToggle />

        {user && (
          <>
            <Link
              to="/dashboard/add-lesson"
              className="btn btn-primary hidden sm:inline-flex"
            >
              Write a lesson
            </Link>
            <button
              type="button"
              onClick={toggle}
              aria-expanded={isOpen}
              aria-controls="account-menu"
              aria-label="Account menu"
              className="hidden h-11 w-11 items-center justify-center rounded-full lg:inline-flex"
            >
              <Avatar name={user.name} photoURL={user.photoURL} />
            </button>
          </>
        )}
        {!user && !loading && (
          <div className="hidden items-center gap-2 lg:flex">
            <Link to="/login" className="btn btn-secondary">
              Sign in
            </Link>
            <Link to="/register" className="btn btn-primary">
              Create account
            </Link>
          </div>
        )}

        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          aria-controls="account-menu"
          aria-label="Menu"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-xl hover:bg-sunken lg:hidden"
        >
          {isOpen ? <FaXmark /> : <FaBars />}
        </button>
      </div>

      {isOpen && (
        <Menu
          id="account-menu"
          onSignOut={handleSignOut}
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-surface p-4 lg:inset-x-auto lg:right-6 lg:mt-2 lg:w-64 lg:rounded-xl lg:border lg:p-3 lg:shadow-xl"
        />
      )}
    </header>
  );
};
