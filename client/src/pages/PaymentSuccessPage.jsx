import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTitle } from "../hooks/useTitle";
import { Page } from "../layouts/SiteLayout";
import api from "../services/api";

const ATTEMPTS = 5;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const PaymentSuccessPage = () => {
  useTitle("Payment");
  const { isPremium, refreshUser } = useAuth();
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    if (isPremium || !sessionId) return undefined;
    let active = true;

    const confirm = async () => {
      for (let attempt = 0; active && attempt < ATTEMPTS; attempt += 1) {
        try {
          const { data } = await api.post("/stripe/verify-payment", {
            sessionId,
          });
          if (data.isPremium) {
            if (active) await refreshUser();
            return;
          }
        } catch (error) {
          console.error("Payment check failed:", error);
        }
        await wait(2000);
      }
      if (active) setGaveUp(true);
    };
    confirm();

    return () => {
      active = false;
    };
    // refreshUser changes identity with every account update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPremium, sessionId]);

  if (isPremium) {
    return (
      <Page>
        <h1 className="text-4xl font-bold tracking-tight">You have Premium</h1>
        <p className="mt-3 max-w-prose text-lg text-muted">
          Every premium lesson is open to you now, and you can publish your own.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/lessons" className="btn btn-primary">
            Browse lessons
          </Link>
          <Link to="/dashboard/add-lesson" className="btn btn-secondary">
            Write a lesson
          </Link>
        </div>
      </Page>
    );
  }

  if (gaveUp || !sessionId) {
    return (
      <Page>
        <h1 className="text-4xl font-bold tracking-tight">
          We could not confirm the payment yet
        </h1>
        <p className="mt-3 max-w-prose text-lg text-muted">
          If your card was charged, Premium will switch on by itself once Stripe
          confirms it. You do not need to pay again. If it has not appeared in an
          hour, contact us with your receipt.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            Check again
          </button>
          <Link to="/meet-the-developer" className="btn btn-secondary">
            Contact us
          </Link>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <div role="status">
        <h1 className="text-4xl font-bold tracking-tight">
          Confirming your payment
        </h1>
        <p className="mt-3 text-lg text-muted">
          This takes a few seconds. Keep this page open.
        </p>
      </div>
    </Page>
  );
};

export default PaymentSuccessPage;
