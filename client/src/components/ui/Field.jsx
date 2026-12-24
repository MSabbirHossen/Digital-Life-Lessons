import { useId } from "react";

/**
 * A labelled control with its hint and error wired up for screen readers.
 * `as` is "input", "select" or "textarea".
 */
export const Field = ({
  label,
  hint,
  error,
  as: Control = "input",
  optional = false,
  hideLabel = false,
  className = "",
  ...props
}) => {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={hideLabel ? "sr-only" : "mb-1.5 block font-semibold"}
      >
        {label}
        {optional && (
          <span className="font-normal text-muted"> (optional)</span>
        )}
      </label>
      <Control
        id={id}
        className="input"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        {...props}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
};

export const SelectField = ({ options, placeholder, ...props }) => (
  <Field as="select" {...props}>
    {placeholder && <option value="">{placeholder}</option>}
    {options.map((option) => {
      const { value, label } =
        typeof option === "string" ? { value: option, label: option } : option;
      return (
        <option key={value} value={value}>
          {label}
        </option>
      );
    })}
  </Field>
);
