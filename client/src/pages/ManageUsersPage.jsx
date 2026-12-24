import { useState } from "react";
import { toast } from "react-toastify";
import { Avatar } from "../components/ui/Avatar";
import { useConfirm } from "../components/ui/Confirm";
import { Field, SelectField } from "../components/ui/Field";
import {
  EmptyState,
  ErrorState,
  PageHeading,
  PageLoader,
  Pagination,
} from "../components/ui/States";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useTitle } from "../hooks/useTitle";
import { formatDate, plural } from "../lib/format";
import api, { errorMessage } from "../services/api";

const ROLES = [
  { value: "user", label: "Member" },
  { value: "moderator", label: "Moderator" },
  { value: "admin", label: "Admin" },
];

const ROLE_EFFECT = {
  user: "They will lose access to moderation and admin tools.",
  moderator: "They will be able to review reports, and feature or delete lessons.",
  admin: "They will be able to manage every member and lesson, including yours.",
};

const ManageUsersPage = () => {
  useTitle("Members");
  const { user: me } = useAuth();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState("");
  const search = useDebouncedValue(searchText.trim());
  const { data, error, reload, setData } = useApi("/auth/admin/users", {
    page,
    search,
  });

  const change = async (path, body, message) => {
    try {
      const response = await api.post(`/auth/admin/${path}`, body);
      setData((current) => ({
        ...current,
        users: current.users.map((user) =>
          user._id === body.userId ? response.data.user : user,
        ),
      }));
      toast.success(message);
    } catch (failure) {
      toast.error(errorMessage(failure));
    }
  };

  const changeRole = async (user, role) => {
    const { label } = ROLES.find((item) => item.value === role);
    const ok = await confirm({
      title: `Make ${user.name} a ${label.toLowerCase()}?`,
      body: ROLE_EFFECT[role],
      action: "Change role",
    });
    if (ok) {
      change("assign-role", { userId: user._id, role }, "Role changed.");
    }
  };

  const remove = async (user) => {
    const ok = await confirm({
      title: `Delete ${user.name}?`,
      body: "Their sign-in, lessons, comments and saves will be gone for good.",
      action: "Delete member",
    });
    if (!ok) return;
    try {
      await api.post("/auth/admin/delete-user", { userId: user._id });
      toast.success("Member deleted.");
      reload();
    } catch (failure) {
      toast.error(errorMessage(failure));
    }
  };

  return (
    <>
      <PageHeading title="Members" />
      <Field
        label="Search by name or email"
        type="search"
        className="mb-6 max-w-md"
        value={searchText}
        onChange={(event) => {
          setSearchText(event.target.value);
          setPage(1);
        }}
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <PageLoader />
      ) : data.users.length === 0 ? (
        <EmptyState title="Nobody matches that search" />
      ) : (
        <ul className="space-y-3">
          {data.users.map((user) => {
            const isMe = user._id === me._id;
            return (
              <li
                key={user._id}
                className="flex flex-col gap-4 rounded-xl bg-surface p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={user.name} photoURL={user.photoURL} size="md" />
                  <div className="min-w-0">
                    <p className="break-words font-semibold">
                      {user.name}
                      {isMe && " (you)"}
                    </p>
                    <p className="break-all text-sm text-muted">{user.email}</p>
                    <p className="flex flex-wrap gap-x-4 text-sm text-muted">
                      <span>Joined {formatDate(user.createdAt)}</span>
                      <span>{plural(user.lessonsCreated, "lesson")}</span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <SelectField
                    label={`Role of ${user.name}`}
                    hideLabel
                    options={ROLES}
                    value={user.role}
                    disabled={isMe}
                    onChange={(event) => changeRole(user, event.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      change(
                        "toggle-premium",
                        { userId: user._id, isPremium: !user.isPremium },
                        user.isPremium ? "Premium removed." : "Premium given.",
                      )
                    }
                  >
                    {user.isPremium ? "Remove Premium" : "Give Premium"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      change(
                        "set-badge",
                        { userId: user._id, specialBadge: !user.specialBadge },
                        user.specialBadge ? "Badge removed." : "Badge given.",
                      )
                    }
                  >
                    {user.specialBadge ? "Remove badge" : "Give badge"}
                  </button>
                  {!isMe && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => remove(user)}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination pagination={data?.pagination} onChange={setPage} />
    </>
  );
};

export default ManageUsersPage;
