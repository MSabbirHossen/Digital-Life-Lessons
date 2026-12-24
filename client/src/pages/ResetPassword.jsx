import { sendPasswordResetEmail } from "firebase/auth";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Field } from "../components/ui/Field";
import { auth } from "../config/firebase";
import { useTitle } from "../hooks/useTitle";
import { authErrorMessage } from "../lib/authErrors";

const ResetPassword = () => {
  useTitle("Reset password");
  const [sentTo, setSentTo] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email").trim();
    setBusy(true);
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email);
      setSentTo(email);
    } catch (failure) {
      // Do not reveal whether an address has an account.
      if (failure.code === "auth/user-not-found") setSentTo(email);
      else setError(authErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 sm:py-16">
      <h1 className="mb-3 text-3xl font-bold tracking-tight">
        Reset your password
      </h1>
      {sentTo ? (
        <p role="status">
          If {sentTo} has an account, a reset link is on its way. Check your
          spam folder if it does not arrive in a few minutes.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <p className="text-muted">
            Enter your email and we will send you a link to choose a new one.
          </p>
          <Field label="Email" name="email" type="email" autoComplete="email" required />
          {error && (
            <p role="alert" className="font-semibold text-danger">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="btn btn-primary w-full">
            {busy ? "Sending" : "Send reset link"}
          </button>
        </form>
      )}
      <Link to="/login" className="link mt-7 inline-block">
        Back to sign in
      </Link>
    </div>
  );
};

export default ResetPassword;
