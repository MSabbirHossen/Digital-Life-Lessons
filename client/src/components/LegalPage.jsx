import { useTitle } from "../hooks/useTitle";
import { Page } from "../layouts/SiteLayout";

export const LegalPage = ({ title, updated, sections }) => {
  useTitle(title);
  return (
    <Page>
      <div className="max-w-reading">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-muted">Last updated {updated}</p>
        {sections.map(([heading, ...paragraphs]) => (
          <section key={heading} className="mt-9">
            <h2 className="text-xl font-bold">{heading}</h2>
            {paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-3 leading-relaxed">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>
    </Page>
  );
};
