import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Field, SelectField } from "../components/ui/Field";
import { ErrorState, PageLoader } from "../components/ui/States";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { useTitle } from "../hooks/useTitle";
import { Page } from "../layouts/SiteLayout";
import { EMOTIONAL_TONES, LESSON_CATEGORIES, toneClass } from "../lib/lessons";
import api, { errorMessage } from "../services/api";

const DRAFT_KEY = "lesson-draft";
const MAX_LENGTH = 5000;

const BLANK = {
  title: "",
  description: "",
  category: "Personal Growth",
  emotionalTone: "Thoughtful",
  imageURL: "",
  visibility: "Public",
  accessLevel: "Free",
};

const readDraft = () => {
  try {
    return { ...BLANK, ...JSON.parse(localStorage.getItem(DRAFT_KEY)) };
  } catch {
    return BLANK;
  }
};

const LessonForm = ({ lesson }) => {
  const navigate = useNavigate();
  const { isPremium, isAdmin, refreshUser } = useAuth();
  const [values, setValues] = useState(() =>
    lesson
      ? Object.fromEntries(
          Object.keys(BLANK).map((name) => [name, lesson[name] ?? BLANK[name]]),
        )
      : readDraft(),
  );
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const canUsePremium =
    isPremium || isAdmin || lesson?.accessLevel === "Premium";

  const field = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event) => {
      const next = { ...values, [name]: event.target.value };
      setValues(next);
      setErrors({ ...errors, [name]: undefined });
      if (!lesson) localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    },
  });

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const body = {
        ...values,
        accessLevel: canUsePremium ? values.accessLevel : "Free",
      };
      const { data } = lesson
        ? await api.put(`/lessons/${lesson._id}`, body)
        : await api.post("/lessons", body);
      if (!lesson) {
        localStorage.removeItem(DRAFT_KEY);
        refreshUser().catch(() => {}); // Only updates the lesson count.
      }
      toast.success(lesson ? "Changes saved." : "Lesson published.");
      navigate(`/lessons/${data.lesson._id}`);
    } catch (error) {
      setErrors(error.response?.data?.errors ?? {});
      toast.error(errorMessage(error));
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-10"
    >
      <div>
        <div
          className={`on-tone ${toneClass(values.emotionalTone)} rounded-t-xl p-5 text-pen transition-colors sm:p-7`}
        >
          <label htmlFor="lesson-title" className="mb-1 block font-semibold">
            What did you learn?
          </label>
          <textarea
            id="lesson-title"
            {...field("title")}
            error={undefined}
            rows={2}
            required
            minLength={3}
            maxLength={200}
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? "lesson-title-error" : undefined}
            placeholder="Say it in one sentence"
            className="w-full resize-none rounded-lg bg-transparent font-serif text-2xl font-semibold leading-snug outline-offset-4 placeholder:text-pen/70 sm:text-3xl"
          />
          {errors.title && (
            <p id="lesson-title-error" className="mt-1 font-semibold">
              {errors.title}
            </p>
          )}
        </div>
        <div className="rounded-b-xl bg-surface p-5 sm:p-7">
          <label htmlFor="lesson-story" className="mb-1 block font-semibold">
            What happened?
          </label>
          <textarea
            id="lesson-story"
            {...field("description")}
            error={undefined}
            rows={14}
            required
            minLength={10}
            maxLength={MAX_LENGTH}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby="lesson-story-hint"
            placeholder="Where you were, what went wrong or right, and what you do differently now"
            className="w-full resize-y rounded-lg bg-transparent font-serif text-lg leading-relaxed outline-offset-4 placeholder:text-muted"
          />
          <p id="lesson-story-hint" className="mt-2 text-sm text-muted">
            {errors.description && (
              <span className="mr-2 text-danger">{errors.description}</span>
            )}
            {values.description.length.toLocaleString()} of{" "}
            {MAX_LENGTH.toLocaleString()} characters
            {!lesson && ". Your draft is kept in this browser."}
          </p>
        </div>
      </div>

      <div className="space-y-5">
        <SelectField
          label="Tone"
          hint="Sets the colour of your lesson."
          options={EMOTIONAL_TONES}
          {...field("emotionalTone")}
        />
        <SelectField
          label="Topic"
          options={LESSON_CATEGORIES}
          {...field("category")}
        />
        <SelectField
          label="Who can see it"
          options={[
            { value: "Public", label: "Everyone" },
            { value: "Private", label: "Only me" },
          ]}
          {...field("visibility")}
        />
        <SelectField
          label="Who can read it in full"
          disabled={!canUsePremium}
          hint={
            canUsePremium
              ? undefined
              : "Premium members can also publish for other Premium members."
          }
          options={[
            { value: "Free", label: "All readers" },
            { value: "Premium", label: "Premium members" },
          ]}
          {...field("accessLevel")}
          value={canUsePremium ? values.accessLevel : "Free"}
        />
        <Field
          label="Image address"
          optional
          type="url"
          pattern="https://.+"
          title="An address that starts with https://"
          placeholder="https://"
          {...field("imageURL")}
        />
        <div className="flex flex-wrap gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving
              ? "Saving"
              : lesson
                ? "Save changes"
                : values.visibility === "Private"
                  ? "Save lesson"
                  : "Publish lesson"}
          </button>
          <Link
            to={lesson ? `/lessons/${lesson._id}` : "/dashboard"}
            className="btn btn-secondary"
          >
            Cancel
          </Link>
        </div>
      </div>
    </form>
  );
};

const EditLesson = ({ id }) => {
  const { data, error, reload } = useApi(`/lessons/${id}`);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <PageLoader />;
  return <LessonForm key={id} lesson={data.lesson} />;
};

const LessonEditor = () => {
  const { id } = useParams();
  const title = id ? "Edit lesson" : "Write a lesson";
  useTitle(title);
  return (
    <Page>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">{title}</h1>
      {id ? <EditLesson id={id} /> : <LessonForm />}
    </Page>
  );
};

export default LessonEditor;
