import { FaLock, FaStar } from "react-icons/fa6";

export const PremiumBadge = ({ locked = false }) => (
  <span className="inline-flex items-center gap-1.5 rounded-md bg-pen px-2 py-1 text-sm font-semibold text-[#fff]">
    {locked ? (
      <FaLock aria-hidden="true" className="text-xs" />
    ) : (
      <FaStar aria-hidden="true" className="text-xs text-tone-inspiring" />
    )}
    Premium
  </span>
);
