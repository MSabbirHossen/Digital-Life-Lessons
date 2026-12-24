import { Link } from "react-router-dom";
import { useTitle } from "../hooks/useTitle";
import { Page } from "../layouts/SiteLayout";

const PaymentCancelPage = () => {
  useTitle("Payment cancelled");
  return (
    <Page>
      <h1 className="text-4xl font-bold tracking-tight">Payment cancelled</h1>
      <p className="mt-3 max-w-prose text-lg text-muted">
        Your card was not charged. Your account and lessons are unchanged.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link to="/pricing" className="btn btn-primary">
          Back to Premium
        </Link>
        <Link to="/lessons" className="btn btn-secondary">
          Browse lessons
        </Link>
      </div>
    </Page>
  );
};

export default PaymentCancelPage;
