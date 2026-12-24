import { useState } from "react";
import { FaCheck, FaMinus } from "react-icons/fa6";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import { useTitle } from "../hooks/useTitle";
import { Page } from "../layouts/SiteLayout";
import { PREMIUM_PRICE } from "../lib/lessons";
import { loginPath } from "../lib/redirect";
import api, { errorMessage } from "../services/api";

const FEATURES = [
  ["Read, like, save and comment on free lessons", true],
  ["Publish public and private lessons", true],
  ["Read every premium lesson", false],
  ["Publish lessons for Premium members", false],
  ["Premium badge on your public page", false],
];

const QUESTIONS = [
  [
    "Will I be charged again?",
    "No. It is a single payment, not a subscription.",
  ],
  [
    "How do I pay?",
    "With a credit or debit card on Stripe’s secure page. We never see your card number.",
  ],
  [
    "When does it start?",
    "As soon as the payment goes through, usually within a few seconds.",
  ],
];

const Mark = ({ included }) =>
  included ? (
    <>
      <FaCheck aria-hidden="true" className="mx-auto text-action" />
      <span className="sr-only">Included</span>
    </>
  ) : (
    <>
      <FaMinus aria-hidden="true" className="mx-auto text-muted" />
      <span className="sr-only">Not included</span>
    </>
  );

const UpgradeButton = () => {
  const { user, isPremium } = useAuth();
  const [busy, setBusy] = useState(false);

  if (isPremium) return <p className="font-semibold">You have Premium.</p>;
  if (!user) {
    return (
      <Link to={loginPath("/pricing")} className="btn btn-pen">
        Sign in to get Premium
      </Link>
    );
  }

  const upgrade = async () => {
    setBusy(true);
    try {
      const { data } = await api.post("/stripe/create-checkout-session");
      window.location.assign(data.url);
    } catch (error) {
      toast.error(errorMessage(error));
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={upgrade}
      disabled={busy}
      className="btn btn-pen"
    >
      {busy ? "Opening Stripe" : "Get Premium"}
    </button>
  );
};

const PricingPage = () => {
  useTitle("Premium");
  return (
    <Page>
      <section className="on-tone grid gap-8 rounded-xl bg-tone-inspiring p-6 text-pen sm:p-10 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Pay once, read everything
          </h1>
          <p className="mt-4 max-w-lg text-lg">
            Premium opens the lessons their authors keep for members, and lets
            you publish members-only lessons of your own.
          </p>
        </div>
        <div>
          <p className="text-4xl font-bold">{PREMIUM_PRICE}</p>
          <p className="mb-4">one time</p>
          <UpgradeButton />
        </div>
      </section>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1.3fr_1fr]">
        <section>
          <h2 className="mb-4 text-2xl font-bold">What you get</h2>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-ink">
                <th scope="col" className="py-3 pr-3 font-semibold">
                  Feature
                </th>
                <th scope="col" className="w-16 py-3 text-center font-semibold sm:w-24">
                  Free
                </th>
                <th scope="col" className="w-20 py-3 text-center font-semibold sm:w-24">
                  Premium
                </th>
              </tr>
            </thead>
            <tbody>
              {FEATURES.map(([feature, isFree]) => (
                <tr key={feature} className="border-b border-line">
                  <th scope="row" className="py-4 pr-3 font-normal">
                    {feature}
                  </th>
                  <td className="text-center">
                    <Mark included={isFree} />
                  </td>
                  <td className="text-center">
                    <Mark included />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section>
          <h2 className="mb-4 text-2xl font-bold">Questions</h2>
          <dl className="space-y-6">
            {QUESTIONS.map(([question, answer]) => (
              <div key={question}>
                <dt className="font-semibold">{question}</dt>
                <dd className="mt-1 text-muted">{answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </Page>
  );
};

export default PricingPage;
