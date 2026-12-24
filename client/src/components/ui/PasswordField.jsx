import { useState } from "react";
import { Field } from "./Field";

export const PasswordField = (props) => {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <Field
        label="Password"
        name="password"
        required
        type={visible ? "text" : "password"}
        {...props}
      />
      <label className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={visible}
          onChange={() => setVisible(!visible)}
          className="h-4 w-4 accent-action"
        />
        Show password
      </label>
    </div>
  );
};
