import { useState } from "react";
import { EMOTIONAL_TONES, toneClass } from "../../lib/lessons";

const SIZES = {
  sm: "h-9 w-9 text-sm",
  md: "h-12 w-12 text-lg",
  lg: "h-20 w-20 text-3xl",
};

/** Decorative: always place it next to the person's name. */
export const Avatar = ({ name = "", photoURL, size = "sm" }) => {
  const [failedUrl, setFailedUrl] = useState(null);
  const box = `${SIZES[size]} shrink-0 rounded-full`;

  if (photoURL && failedUrl !== photoURL) {
    return (
      <img
        src={photoURL}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(photoURL)}
        className={`${box} bg-sunken object-cover`}
      />
    );
  }

  const code = [...name].reduce((sum, c) => sum + c.codePointAt(0), 0);
  const tone = EMOTIONAL_TONES[code % EMOTIONAL_TONES.length];
  return (
    <span
      aria-hidden="true"
      className={`${box} ${toneClass(tone)} inline-flex items-center justify-center font-semibold text-pen`}
    >
      {[...name.trim()][0]?.toUpperCase() || "?"}
    </span>
  );
};
