import { useState } from "react";
import { toast } from "react-toastify";
import { useAuth } from "../context/AuthContext";
import api, { errorMessage } from "../services/api";

/**
 * Like and save for one lesson. The button changes at once and goes back if
 * the server refuses.
 */
export const useLessonActions = (lesson, { onSavedChange } = {}) => {
  const { user, setUser } = useAuth();
  const [liked, setLiked] = useState(Boolean(lesson.isLiked));
  const [likes, setLikes] = useState(lesson.likesCount || 0);
  const [saved, setSaved] = useState(Boolean(lesson.isFavorited));
  const [busy, setBusy] = useState(false);

  const run = async (verb, optimistic, request, undo) => {
    if (!user) {
      toast.info(`Sign in to ${verb} lessons.`);
      return;
    }
    if (busy) return;
    setBusy(true);
    optimistic();
    try {
      await request();
    } catch (error) {
      undo();
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const toggleLike = () =>
    run(
      "like",
      () => {
        setLiked(!liked);
        setLikes(likes + (liked ? -1 : 1));
      },
      async () => {
        const { data } = await api.post(`/lessons/${lesson._id}/like`);
        setLiked(data.isLiked);
        setLikes(data.likesCount);
      },
      () => {
        setLiked(liked);
        setLikes(likes);
      },
    );

  const toggleSave = () =>
    run(
      "save",
      () => setSaved(!saved),
      async () => {
        await api.post(`/lessons/favorites/${saved ? "remove" : "add"}`, {
          lessonId: lesson._id,
        });
        setUser({
          ...user,
          lessonsSaved: Math.max(0, user.lessonsSaved + (saved ? -1 : 1)),
        });
        onSavedChange?.(!saved);
      },
      () => setSaved(saved),
    );

  return { liked, likes, saved, toggleLike, toggleSave };
};
