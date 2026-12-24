// Runs before the page paints so dark mode never flashes white.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem("theme");
  } catch {
    // Storage can be blocked; fall back to the system setting.
  }
  var dark = saved
    ? saved === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", dark);
})();
