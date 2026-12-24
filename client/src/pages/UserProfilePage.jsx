import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { PremiumBadge } from "../components/PremiumBadge";
import { Avatar } from "../components/ui/Avatar";
import { Dialog } from "../components/ui/Dialog";
import { Field } from "../components/ui/Field";
import { PageHeading } from "../components/ui/States";
import { useAuth } from "../context/AuthContext";
import { useTitle } from "../hooks/useTitle";
import { formatDate } from "../lib/format";
import api, { errorMessage } from "../services/api";

const ProfileForm = () => {
  const { user, setUser } = useAuth();
  const [values, setValues] = useState({
    name: user.name,
    photoURL: user.photoURL,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const field = (name) => ({
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      setValues({ ...values, [name]: event.target.value });
      setErrors({ ...errors, [name]: undefined });
    },
  });

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put("/auth/profile", values);
      setUser(data.user);
      toast.success("Profile saved.");
    } catch (error) {
      setErrors(error.response?.data?.errors ?? {});
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="panel space-y-5">
      <div className="flex items-center gap-4">
        <Avatar name={values.name} photoURL={values.photoURL} size="lg" />
        <div className="min-w-0">
          <p className="break-words font-semibold">{user.email}</p>
          <p className="text-muted">Joined {formatDate(user.createdAt)}</p>
          <Link to={`/profile/${user._id}`} className="link mt-1 inline-block">
            See your public page
          </Link>
        </div>
      </div>
      <Field
        label="Name"
        required
        minLength={2}
        maxLength={100}
        autoComplete="name"
        {...field("name")}
      />
      <Field
        label="Photo address"
        optional
        type="url"
        pattern="https://.+"
        title="An address that starts with https://"
        placeholder="https://"
        {...field("photoURL")}
      />
      <button type="submit" disabled={saving} className="btn btn-primary">
        {saving ? "Saving" : "Save profile"}
      </button>
    </form>
  );
};

const DeleteAccount = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setDeleting(true);
    try {
      await api.delete("/auth/me");
      navigate("/");
      await signOut();
      toast.success("Your account and lessons are deleted.");
    } catch (error) {
      toast.error(errorMessage(error));
      setDeleting(false);
    }
  };

  return (
    <section className="mt-12">
      <h2 className="text-xl font-bold">Delete account</h2>
      <p className="mt-2 max-w-prose text-muted">
        This removes your account, lessons, comments and saved lessons. It
        cannot be undone
        {user.isPremium && ", and Premium is not transferred to a new account"}.
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-danger mt-4"
      >
        Delete my account
      </button>
      {open && (
        <Dialog
          title="Delete your account?"
          onClose={() => {
            setOpen(false);
            setTyped("");
          }}
        >
          <form onSubmit={submit} className="space-y-5">
            <Field
              label={`Type ${user.email} to confirm`}
              autoComplete="off"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
            <button
              type="submit"
              className="btn btn-danger w-full"
              disabled={
                deleting ||
                typed.trim().toLowerCase() !== user.email.toLowerCase()
              }
            >
              {deleting ? "Deleting" : "Delete everything"}
            </button>
          </form>
        </Dialog>
      )}
    </section>
  );
};

const UserProfilePage = () => {
  useTitle("Profile");
  const { isPremium } = useAuth();
  return (
    <div className="max-w-2xl">
      <PageHeading title="Profile" action={isPremium && <PremiumBadge />} />
      <ProfileForm />
      <DeleteAccount />
    </div>
  );
};

export default UserProfilePage;
