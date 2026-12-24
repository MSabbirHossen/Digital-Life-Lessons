import { useState } from "react";
import { formatDate, plural } from "../lib/format";

const DAY = 24 * 60 * 60 * 1000;

/** Fills in the days with no activity, which the API leaves out. */
const fillDays = (since, counts) => {
  const byDay = new Map(counts.map(({ _id, count }) => [_id, count]));
  return Array.from({ length: 30 }, (_, index) => {
    const day = new Date(new Date(since).getTime() + index * DAY)
      .toISOString()
      .slice(0, 10);
    return { day, count: byDay.get(day) ?? 0 };
  });
};

export const DailyBars = ({ title, unit, since, counts }) => {
  const [active, setActive] = useState(null);
  const days = fillDays(since, counts);
  const total = days.reduce((sum, { count }) => sum + count, 0);
  const max = Math.max(1, ...days.map(({ count }) => count));
  const label = ({ day, count }) =>
    `${formatDate(`${day}T12:00:00`)}: ${plural(count, unit)}`;

  return (
    <section className="panel">
      <h2 className="text-lg font-bold">{title}</h2>
      <p aria-live="off" className="mt-1 text-muted">
        {active === null
          ? `${plural(total, unit)} in the last 30 days`
          : label(days[active])}
      </p>
      <div
        aria-hidden="true"
        className="mt-5 flex h-28 items-end border-b border-field"
        onPointerLeave={() => setActive(null)}
      >
        {days.map(({ day, count }, index) => (
          <div
            key={day}
            onPointerEnter={() => setActive(index)}
            className="flex h-full flex-1 items-end px-px"
          >
            <div
              className={`w-full rounded-t ${active === index ? "bg-ink" : "bg-action"}`}
              style={{ height: count ? `${(count / max) * 100}%` : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-sm text-muted">
        <span>{formatDate(`${days[0].day}T12:00:00`)}</span>
        <span>{formatDate(`${days[29].day}T12:00:00`)}</span>
      </div>
      <details className="mt-3 text-sm">
        <summary className="min-h-9 cursor-pointer font-semibold">
          Show as a list
        </summary>
        <ul className="mt-1 text-muted">
          {days
            .filter(({ count }) => count > 0)
            .map((item) => (
              <li key={item.day}>{label(item)}</li>
            ))}
          {total === 0 && <li>Nothing in this period</li>}
        </ul>
      </details>
    </section>
  );
};
