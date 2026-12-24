const MESSAGES = {
  "auth/invalid-credential": "That email and password do not match.",
  "auth/wrong-password": "That email and password do not match.",
  "auth/user-not-found": "That email and password do not match.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/email-already-in-use":
    "This email already has an account. Sign in instead.",
  "auth/weak-password": "Choose a longer password.",
  "auth/password-does-not-meet-requirements":
    "Choose a stronger password: longer, with a mix of letters and numbers.",
  "auth/too-many-requests":
    "Too many attempts. Wait a few minutes, or reset your password.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/popup-blocked":
    "Your browser blocked the Google window. Allow pop-ups and try again.",
  "auth/network-request-failed":
    "We could not reach the server. Check your connection and try again.",
};

/** Returns null when the person simply closed the Google window. */
export const authErrorMessage = (error) => {
  if (
    ["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(
      error?.code,
    )
  ) {
    return null;
  }
  return MESSAGES[error?.code] || "Sign-in did not work. Please try again.";
};
