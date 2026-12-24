import { createContext, useCallback, useContext, useState } from "react";
import { Dialog } from "./Dialog";

const ConfirmContext = createContext(null);

/** `await confirm({ title, body, action })` resolves to true or false. */
export const ConfirmProvider = ({ children }) => {
  const [request, setRequest] = useState(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => setRequest({ ...options, resolve })),
    [],
  );

  const answer = (value) => {
    request.resolve(value);
    setRequest(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {request && (
        <Dialog title={request.title} onClose={() => answer(false)}>
          <p className="text-muted">{request.body}</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => answer(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => answer(true)}
            >
              {request.action}
            </button>
          </div>
        </Dialog>
      )}
    </ConfirmContext.Provider>
  );
};

export const useConfirm = () => useContext(ConfirmContext);
