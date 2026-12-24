import {
  FaFacebookF,
  FaGithub,
  FaInstagram,
  FaLinkedinIn,
} from "react-icons/fa6";
import { useTitle } from "../hooks/useTitle";
import { Page } from "../layouts/SiteLayout";
import { SUPPORT_EMAIL } from "../lib/contact";

const LINKS = [
  ["LinkedIn", "https://www.linkedin.com/in/ms-hossen/", FaLinkedinIn],
  ["GitHub", "https://github.com/MSabbirHossen", FaGithub],
  ["Instagram", "https://www.instagram.com/parttimecoder/", FaInstagram],
  ["Facebook", "https://www.facebook.com/parttimecoder/", FaFacebookF],
];

const MeetDeveloper = () => {
  useTitle("About and contact");
  return (
    <Page className="grid gap-10 md:grid-cols-[minmax(0,20rem)_1fr] md:gap-14">
      <img
        src="/developer-photo.jpg"
        alt="MS Hossen"
        width="640"
        height="961"
        className="aspect-[4/5] w-full max-w-xs rounded-xl bg-sunken object-cover md:max-w-none"
      />
      <div className="max-w-prose">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Hi, I am MS Hossen
        </h1>
        <p className="mt-5 text-lg">
          I built Digital Life Lessons as a place to keep the things life teaches
          us, so the next person does not have to start from zero.
        </p>
        <p className="mt-4 text-lg">
          The code is{" "}
          <a
            href="https://github.com/MSabbirHossen/Digital-Life-Lessons"
            className="link"
          >
            open on GitHub
          </a>
          .
        </p>
        <h2 className="mt-10 text-2xl font-bold">Get in touch</h2>
        <p className="mt-2 text-muted">
          For feedback, a problem with a payment, or a question about your
          account.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {SUPPORT_EMAIL && (
            <a href={`mailto:${SUPPORT_EMAIL}`} className="btn btn-primary">
              Email {SUPPORT_EMAIL}
            </a>
          )}
          {LINKS.map(([label, href, Icon]) => (
            <a key={label} href={href} className="btn btn-secondary">
              <Icon aria-hidden="true" />
              {label}
            </a>
          ))}
        </div>
      </div>
    </Page>
  );
};

export default MeetDeveloper;
