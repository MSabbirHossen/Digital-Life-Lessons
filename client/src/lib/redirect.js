/** Only allows paths inside this site, so a link cannot send people elsewhere. */
export const safeRedirect = (target, fallback = "/dashboard") => {
  if (typeof target !== "string" || !target.startsWith("/")) return fallback;
  const url = new URL(target, window.location.origin);
  return url.origin === window.location.origin
    ? `${url.pathname}${url.search}${url.hash}`
    : fallback;
};

export const loginPath = (from) =>
  `/login?redirect=${encodeURIComponent(from)}`;
