import { useState } from "react";
import { toast } from "react-toastify";
import { REPORT_REASONS } from "../lib/lessons";
import api, { errorMessage } from "../services/api";
import { Dialog } from "./ui/Dialog";
import { Field, SelectField } from "./ui/Field";

export const ReportDialog = ({ lessonId, onClose }) => {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    try {
      await api.post(`/lessons/${lessonId}/report`, { reason, description });
      toast.success("Report sent. A moderator will look at it.");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
      setSending(false);
    }
  };

  return (
    <Dialog title="Report this lesson" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <SelectField
          label="What is wrong with it?"
          placeholder="Choose a reason"
          options={REPORT_REASONS}
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        <Field
          as="textarea"
          label="Details"
          optional
          rows={4}
          maxLength={500}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={sending}>
            {sending ? "Sending" : "Send report"}
          </button>
        </div>
      </form>
    </Dialog>
  );
};
