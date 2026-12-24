import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LessonGrid } from "../components/LessonGrid";
import { PremiumBadge } from "../components/PremiumBadge";
import { Avatar } from "../components/ui/Avatar";
import { SelectField } from "../components/ui/Field";
import {
  EmptyState,
  ErrorState,
  PageLoader,
  Pagination,
} from "../components/ui/States";
import { useApi } from "../hooks/useApi";
import { useTitle } from "../hooks/useTitle";
import { Page } from "../layouts/SiteLayout";
import { formatDate, formatNumber } from "../lib/format";

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "popular", label: "Most saved first" },
];

const AuthorProfile = ({ userId }) => {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("newest");
  const { data, loading, error, reload } = useApi(`/auth/profile/${userId}`, {
    page,
    sort,
  });
  useTitle(data?.user.name);

  if (error) {
    return (
      <Page>
        {[400, 404].includes(error.response?.status) ? (
          <EmptyState
            title="We could not find this person"
            action={
              <Link to="/lessons" className="btn btn-primary">
                Browse lessons
              </Link>
            }
          >
            Their account may have been deleted.
          </EmptyState>
        ) : (
          <ErrorState error={error} onRetry={reload} />
        )}
      </Page>
    );
  }
  if (!data) return <PageLoader />;

  const { user, stats, lessons, pagination } = data;
  const figures = [
    ["Lessons", stats.publicLessons],
    ["Likes", stats.likes],
    ["Saves", stats.favorites],
    ["Views", stats.views],
  ];

  return (
    <Page>
      <div className="flex flex-wrap items-center gap-5">
        <Avatar name={user.name} photoURL={user.photoURL} size="lg" />
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">
            {user.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-muted">
            <span>Joined {formatDate(user.createdAt)}</span>
            {user.isPremium && <PremiumBadge />}
            {user.specialBadge && (
              <span className="rounded-md bg-tone-profound px-2 py-1 text-sm font-semibold text-pen">
                Notable contributor
              </span>
            )}
          </div>
        </div>
      </div>
      <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-3">
        {figures.map(([label, value]) => (
          <div key={label} className="flex items-baseline gap-2">
            <dd className="text-xl font-bold">{formatNumber(value)}</dd>
            <dt className="text-muted">{label}</dt>
          </div>
        ))}
      </dl>

      <div className="mb-6 mt-12 flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-2xl font-bold">Lessons</h2>
        {lessons.length > 1 && (
          <SelectField
            label="Order"
            hideLabel
            options={SORTS}
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
          />
        )}
      </div>
      {lessons.length ? (
        <LessonGrid lessons={lessons} dimmed={loading} />
      ) : (
        <EmptyState title="Nothing published yet" />
      )}
      <Pagination pagination={pagination} onChange={setPage} />
    </Page>
  );
};

const AuthorProfilePage = () => {
  const { userId } = useParams();
  return <AuthorProfile key={userId} userId={userId} />;
};

export default AuthorProfilePage;
