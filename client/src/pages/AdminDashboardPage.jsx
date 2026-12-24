import { Link } from "react-router-dom";
import { DailyBars } from "../components/DailyBars";
import { ErrorState, PageHeading, PageLoader } from "../components/ui/States";
import { useApi } from "../hooks/useApi";
import { useTitle } from "../hooks/useTitle";
import { formatNumber, plural } from "../lib/format";

const AdminDashboardPage = () => {
  useTitle("Site overview");
  const { data, error, reload } = useApi("/auth/admin/analytics");
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <PageLoader />;

  const stats = data.analytics;
  const figures = [
    ["Members", stats.totalUsers],
    ["Premium members", stats.premiumUsers],
    ["Public lessons", stats.publicLessons],
    ["Private lessons", stats.privateLessons],
    ["Active writers, 30 days", stats.activeContributors],
  ];
  const largest = Math.max(1, ...stats.topCategories.map((c) => c.count));

  return (
    <>
      <PageHeading title="Site overview" />
      {stats.pendingReports > 0 && (
        <Link
          to="/dashboard/admin/reported-lessons"
          className="on-tone mb-8 block rounded-xl bg-tone-cautionary p-5 font-semibold text-pen underline underline-offset-4"
        >
          {plural(stats.pendingReports, "report")} waiting for review
        </Link>
      )}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-3 xl:grid-cols-5">
        {figures.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-3xl font-bold">{formatNumber(value)}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-10 grid gap-5 xl:grid-cols-2">
        <DailyBars
          title="New members"
          unit="member"
          since={stats.since}
          counts={stats.userGrowth}
        />
        <DailyBars
          title="New lessons"
          unit="lesson"
          since={stats.since}
          counts={stats.lessonGrowth}
        />
      </div>
      <section className="panel mt-5">
        <h2 className="mb-4 text-lg font-bold">Public lessons by topic</h2>
        {stats.topCategories.length === 0 ? (
          <p className="text-muted">No public lessons yet.</p>
        ) : (
          <ul className="space-y-3">
            {stats.topCategories.map(({ _id, count }) => (
              <li
                key={_id}
                className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-3"
              >
                <span>{_id}</span>
                <span
                  aria-hidden="true"
                  className="h-4 rounded-r bg-action"
                  style={{ width: `${(count / largest) * 100}%` }}
                />
                <span className="text-right font-semibold">
                  {formatNumber(count)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
};

export default AdminDashboardPage;
