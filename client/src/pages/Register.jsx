import { Link, useLocation } from "react-router-dom";
import { AuthForm } from "../components/AuthForm";
import { Field } from "../components/ui/Field";
import { PasswordField } from "../components/ui/PasswordField";
import { useAuth } from "../context/AuthContext";
import { useTitle } from "../hooks/useTitle";

const Register = () => {
  useTitle("Create account");
  const { signUp } = useAuth();
  const { search } = useLocation();

  return (
    <AuthForm
      title="Create your account"
      submitLabel="Create account"
      onSubmit={(form) =>
        signUp(
          form.get("name").trim(),
          form.get("email").trim(),
          form.get("password"),
        )
      }
      footer={
        <>
          <p>
            Already have an account?{" "}
            <Link to={`/login${search}`} className="link">
              Sign in
            </Link>
          </p>
          <p className="mt-4 text-sm text-muted">
            By creating an account you agree to the{" "}
            <Link to="/terms" className="underline">
              terms
            </Link>{" "}
            and{" "}
            <Link to="/privacy" className="underline">
              privacy policy
            </Link>
            .
          </p>
        </>
      }
    >
      <Field
        label="Name"
        name="name"
        autoComplete="name"
        hint="Shown next to the lessons you publish."
        pattern=".*\S.*\S.*"
        title="At least 2 characters"
        maxLength={100}
        required
      />
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <PasswordField
        autoComplete="new-password"
        minLength={8}
        hint="At least 8 characters."
      />
    </AuthForm>
  );
};

export default Register;
