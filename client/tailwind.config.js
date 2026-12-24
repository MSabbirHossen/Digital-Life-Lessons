const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      page: token("page"),
      surface: token("surface"),
      sunken: token("sunken"),
      line: token("line"),
      field: token("field"),
      ink: token("ink"),
      muted: token("muted"),
      action: token("action"),
      "action-strong": token("action-strong"),
      "on-action": token("on-action"),
      danger: token("danger"),
      // Text on a tone. Tones are light in both themes, so this never flips.
      pen: "#12292B",
      tone: {
        inspiring: "#FFCB57",
        thoughtful: "#A9CDF2",
        cautionary: "#FFA488",
        joyful: "#F9B7D2",
        reflective: "#C9BFF2",
        humorous: "#CDE486",
        profound: "#93D2C5",
      },
    },
    fontFamily: {
      // The interface speaks in Onest; people's own words are set in Literata.
      sans: [
        '"Onest Variable"',
        '"Noto Sans Bengali"',
        "system-ui",
        "sans-serif",
      ],
      serif: [
        '"Literata Variable"',
        '"Noto Serif Bengali"',
        "Georgia",
        "serif",
      ],
    },
    extend: {
      maxWidth: { page: "76rem", reading: "42rem" },
    },
  },
  plugins: [],
};
