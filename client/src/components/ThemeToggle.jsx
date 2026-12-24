import { useState } from "react";
import { FaMoon, FaSun } from "react-icons/fa6";

export const ThemeToggle = () => {
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  const toggle = () => {
    document.documentElement.classList.toggle("dark", !dark);
    localStorage.setItem("theme", dark ? "light" : "dark");
    setDark(!dark);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Use light theme" : "Use dark theme"}
      className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-sunken"
    >
      {dark ? <FaSun /> : <FaMoon />}
    </button>
  );
};
