import { LegalPage } from "../components/LegalPage";
import { PREMIUM_PRICE } from "../lib/lessons";

const SECTIONS = [
  [
    "Your account",
    "Use an email address that belongs to you and keep your password private. You are responsible for what is published from your account.",
  ],
  [
    "What you publish",
    "Your lessons and comments stay yours. By publishing them you allow us to store them and show them on this site to the readers you choose. Deleting them ends that permission.",
    "Only publish what you have the right to share. Do not post hate, harassment, spam, private details about other people, or anything illegal.",
  ],
  [
    "Moderation",
    "Anyone signed in can report a lesson. We may remove content that breaks these terms, and close accounts that keep breaking them.",
  ],
  [
    "Premium",
    `Premium costs ${PREMIUM_PRICE} once. It opens premium lessons and lets you publish your own for as long as this service runs. It belongs to one account and cannot be transferred.`,
    "If a payment is refunded in full or reversed by your bank, Premium is removed from the account. To ask for a refund, contact us through the About and contact page.",
  ],
  [
    "Lessons are personal experience",
    "They are not medical, legal or financial advice. Speak to a professional before you act on something important.",
  ],
  [
    "The service",
    "We work to keep the site running but cannot promise it will never fail. We may update these terms, and will change the date above when we do.",
  ],
];

const Terms = () => (
  <LegalPage
    title="Terms of use"
    updated="24 December 2026"
    sections={SECTIONS}
  />
);

export default Terms;
