import { useEffect } from "react";

const SITE = "Digital Life Lessons";

export const useTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : SITE;
  }, [title]);
};
