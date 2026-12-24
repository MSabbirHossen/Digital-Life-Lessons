import { useEffect, useId, useRef } from "react";

/** Native modal dialog: focus trapping and Escape come from the browser. */
export const Dialog = ({ title, onClose, children }) => {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-surface p-0 text-ink"
    >
      <div className="p-6">
        <h2 id={titleId} className="mb-3 text-xl font-bold">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
};
