import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { formatDate } from "../lib/format";
import { loginPath } from "../lib/redirect";
import api, { errorMessage } from "../services/api";
import { Avatar } from "./ui/Avatar";
import { useConfirm } from "./ui/Confirm";
import { Field } from "./ui/Field";
import { ErrorState, Pagination } from "./ui/States";

const CommentForm = ({ lessonId, onAdded }) => {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    try {
      await api.post(`/lessons/${lessonId}/comment`, { comment: text });
      setText("");
      onAdded();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <Field
        as="textarea"
        label="Add a comment"
        rows={3}
        maxLength={1000}
        required
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button
        type="submit"
        className="btn btn-primary mt-3"
        disabled={sending || !text.trim()}
      >
        {sending ? "Posting" : "Post comment"}
      </button>
    </form>
  );
};

export const Comments = ({ lessonId }) => {
  const { user, isStaff } = useAuth();
  const { pathname } = useLocation();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const { data, error, reload } = useApi(`/lessons/${lessonId}/comments`, {
    page,
  });

  const remove = async (id) => {
    const ok = await confirm({
      title: "Delete this comment?",
      body: "It will disappear for everyone.",
      action: "Delete comment",
    });
    if (!ok) return;
    try {
      await api.delete(`/lessons/${lessonId}/comment/${id}`);
      reload();
    } catch (failure) {
      toast.error(errorMessage(failure));
    }
  };

  return (
    <section className="no-print mt-14">
      <h2 className="mb-5 text-2xl font-bold">
        Comments{data?.pagination.total ? ` (${data.pagination.total})` : ""}
      </h2>
      {user ? (
        <CommentForm
          lessonId={lessonId}
          onAdded={() => {
            setPage(1);
            reload();
          }}
        />
      ) : (
        <p>
          <Link to={loginPath(pathname)} className="link">
            Sign in
          </Link>{" "}
          to join the conversation.
        </p>
      )}

      {error && (
        <div className="mt-6">
          <ErrorState error={error} onRetry={reload} />
        </div>
      )}
      <ul className="mt-6 divide-y divide-line">
        {data?.comments.map((comment) => (
          <li key={comment._id} className="flex gap-3 py-5">
            <Avatar
              name={comment.userId?.name}
              photoURL={comment.userId?.photoURL}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-semibold">
                  {comment.userId?.name || "Former member"}
                </span>
                <span className="text-sm text-muted">
                  {formatDate(comment.createdAt)}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words">
                {comment.comment}
              </p>
              {(isStaff || (user && user._id === comment.userId?._id)) && (
                <button
                  type="button"
                  onClick={() => remove(comment._id)}
                  className="mt-1 min-h-9 text-sm font-semibold text-danger hover:underline"
                >
                  Delete
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Pagination pagination={data?.pagination} onChange={setPage} />
    </section>
  );
};
