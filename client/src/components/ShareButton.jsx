import { FaArrowUpFromBracket } from "react-icons/fa6";
import { toast } from "react-toastify";

/** Opens the device's share sheet, or copies the link where there is none. */
export const ShareButton = ({ title }) => {
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        toast.error("The link could not be shared. Copy it from the address bar.");
      }
    }
  };

  return (
    <button type="button" onClick={share} className="btn btn-secondary">
      <FaArrowUpFromBracket aria-hidden="true" />
      Share
    </button>
  );
};
