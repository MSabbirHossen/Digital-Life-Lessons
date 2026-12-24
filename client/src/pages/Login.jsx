import { Link, useLocation } from "react-router-dom";
import { AuthForm } from "../components/AuthForm";
import { Field } from "../components/ui/Field";
import { PasswordField } from "../components/ui/PasswordField";
import { useAuth } from "../context/AuthContext";
import { useTitle } from "../hooks/useTitle";

const Login = () => {
  useTitle("Sign in");
  const { signIn } = useAuth();
  const { search } = useLocation();

  return (
    <AuthForm
      title="Sign in"
      submitLabel="Sign in"
      onSubmit={(form) =>
        signIn(form.get("email").trim(), form.get("password"))
      }
      footer={
        <p>
          New here?{" "}
          <Link to={`/register${search}`} className="link">
            Create an account
          </Link>
        </p>
      }
    >
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <PasswordField autoComplete="current-password" />
      <Link to="/reset-password" className="link inline-block">
        Forgot your password?
      </Link>
    </AuthForm>
  );
};

export default Login;
