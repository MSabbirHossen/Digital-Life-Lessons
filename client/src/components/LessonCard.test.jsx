import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import api from "../services/api";
import { LessonCard } from "./LessonCard";

const auth = vi.hoisted(() => ({ user: null, setUser: () => {} }));
vi.mock("../context/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("../services/api", () => ({
  default: { post: vi.fn() },
  errorMessage: () => "Failed",
}));

const lesson = {
  _id: "1",
  title: "Ask first",
  description: "A story",
  category: "Career",
  emotionalTone: "Thoughtful",
  accessLevel: "Free",
  likesCount: 2,
  isLiked: false,
  isFavorited: false,
  isLocked: false,
  userId: { _id: "9", name: "Nadia" },
};
const show = (changes) =>
  render(
    <MemoryRouter>
      <LessonCard lesson={{ ...lesson, ...changes }} />
    </MemoryRouter>,
  );

beforeEach(() => {
  auth.user = { _id: "5", lessonsSaved: 0 };
  api.post.mockReset();
});

test("a locked lesson offers no like or save", () => {
  show({ isLocked: true, accessLevel: "Premium", description: null });
  expect(screen.getByText("Premium")).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("liking shows the count the server returns", async () => {
  api.post.mockResolvedValue({ data: { isLiked: true, likesCount: 7 } });
  show();
  await userEvent.click(screen.getByRole("button", { name: /^Like/ }));
  expect(
    await screen.findByRole("button", { name: "Like, 7 so far" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("a failed like is undone", async () => {
  api.post.mockRejectedValue(new Error("offline"));
  show();
  await userEvent.click(screen.getByRole("button", { name: /^Like/ }));
  expect(
    await screen.findByRole("button", { name: "Like, 2 so far" }),
  ).toHaveAttribute("aria-pressed", "false");
});

test("a lesson whose author left still renders", () => {
  show({ userId: null });
  expect(screen.getByText("Former member")).toBeInTheDocument();
});
