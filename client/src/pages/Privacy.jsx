import { LegalPage } from "../components/LegalPage";

const SECTIONS = [
  [
    "What we store",
    "Your name, email address and, if you add one, the address of your profile photo. The lessons, comments, likes, saves and reports you create. Whether you have Premium, and the payment reference from Stripe that proves it.",
    "Our hosting provider keeps short-lived technical logs of requests to keep the service running. To stop abuse we count some requests by account or IP address; those counts are deleted within a day.",
  ],
  [
    "What other people can see",
    "Your name, photo, join date, badges, public lessons and comments are public. Your email address is never shown publicly. Only the site’s administrators can see it.",
    "Private lessons are hidden from other members. Administrators and moderators can open them when they need to look into a problem.",
  ],
  [
    "Who processes your data",
    "Google Firebase handles sign-in and stores your password in a protected form that we cannot read. Stripe handles payments, and we never receive your card number. MongoDB Atlas stores the site’s data and Vercel hosts the site.",
    "We do not sell your data and we do not show advertising.",
  ],
  [
    "What we keep in your browser",
    "Your sign-in, your light or dark theme, and the draft of a lesson you have not published. We do not use tracking cookies. Images in lessons load from the address their author gave, so that site can see the request.",
  ],
  [
    "Deleting your data",
    "You can delete your account from your profile page at any time. That removes your sign-in, profile, lessons, comments, likes, saves and reports straight away. Stripe keeps payment records for as long as the law requires.",
  ],
  [
    "Questions",
    "Use the links on the About and contact page to ask for a copy of your data or to raise a concern.",
  ],
];

const Privacy = () => (
  <LegalPage
    title="Privacy policy"
    updated="24 December 2026"
    sections={SECTIONS}
  />
);

export default Privacy;
