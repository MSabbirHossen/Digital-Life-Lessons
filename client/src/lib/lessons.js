export const LESSON_CATEGORIES = [
  "Personal Growth",
  "Career",
  "Relationships",
  "Health",
  "Finance",
  "Spirituality",
  "Learning",
  "Other",
];

// Class names are written out in full so Tailwind can find them.
export const TONES = {
  Inspiring: "bg-tone-inspiring",
  Thoughtful: "bg-tone-thoughtful",
  Cautionary: "bg-tone-cautionary",
  Joyful: "bg-tone-joyful",
  Reflective: "bg-tone-reflective",
  Humorous: "bg-tone-humorous",
  Profound: "bg-tone-profound",
};

export const EMOTIONAL_TONES = Object.keys(TONES);

export const toneClass = (tone) => TONES[tone] || "bg-tone-thoughtful";

export const REPORT_REASONS = [
  "Inappropriate Content",
  "Hate Speech or Harassment",
  "Misleading or False Information",
  "Spam or Promotional Content",
  "Sensitive or Disturbing Content",
  "Other",
];

export const PREMIUM_PRICE = "৳1,500";
