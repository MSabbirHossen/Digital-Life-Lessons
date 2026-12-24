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

export const EMOTIONAL_TONES = [
  "Inspiring",
  "Thoughtful",
  "Cautionary",
  "Joyful",
  "Reflective",
  "Humorous",
  "Profound",
];

export const VISIBILITIES = ["Public", "Private"];
export const ACCESS_LEVELS = ["Free", "Premium"];
export const ROLES = ["user", "moderator", "admin"];

export const REPORT_REASONS = [
  "Inappropriate Content",
  "Hate Speech or Harassment",
  "Misleading or False Information",
  "Spam or Promotional Content",
  "Sensitive or Disturbing Content",
  "Other",
];

// Stripe expects the smallest currency unit (1 BDT = 100 poisha).
export const PREMIUM_PRICE = { currency: "bdt", unitAmount: 150000 };
