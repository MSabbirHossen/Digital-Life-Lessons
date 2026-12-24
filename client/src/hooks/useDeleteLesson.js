import { toast } from "react-toastify";
import { useConfirm } from "../components/ui/Confirm";
import api, { errorMessage } from "../services/api";

export const useDeleteLesson = (onDeleted) => {
  const confirm = useConfirm();
  return async (lesson) => {
    const ok = await confirm({
      title: "Delete this lesson?",
      body: `“${lesson.title}” and its comments will be gone for good.`,
      action: "Delete lesson",
    });
    if (!ok) return;
    try {
      await api.delete(`/lessons/${lesson._id}`);
      toast.success("Lesson deleted.");
      onDeleted();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
};
