import { Link } from "react-router-dom";
import { TONES } from "../lib/lessons";

const LINKS = [
  ["/lessons", "Browse lessons"],
  ["/pricing", "Premium"],
  ["/meet-the-developer", "About and contact"],
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
];

export const Footer = () => (
  <footer className="no-print mt-20 bg-surface">
    <div aria-hidden="true" className="flex h-2">
      {Object.values(TONES).map((tone) => (
        <span key={tone} className={`flex-1 ${tone}`} />
      ))}
    </div>
    <div className="mx-auto flex max-w-page flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
      <p className="font-serif text-lg font-bold">Digital Life Lessons</p>
      <nav aria-label="Footer">
        <ul className="flex flex-wrap gap-x-6 gap-y-1">
          {LINKS.map(([to, label]) => (
            <li key={to}>
              <Link
                to={to}
                className="inline-flex min-h-11 items-center hover:underline"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  </footer>
);
