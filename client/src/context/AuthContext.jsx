import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from "firebase/auth";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { auth } from "../config/firebase";
import api, { errorMessage } from "../services/api";

const AuthContext = createContext(null);

const INITIAL = {
  // undefined until Firebase answers, then the uid or "guest"
  sessionKey: undefined,
  user: null,
  emailVerified: true,
  syncError: null,
  loading: true,
};
const GUEST = { ...INITIAL, sessionKey: "guest", loading: false };

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(INITIAL);
  const pendingName = useRef(null);

  const sync = useCallback(async (firebaseUser) => {
    const isCurrent = () => auth.currentUser?.uid === firebaseUser.uid;
    setSession({
      sessionKey: firebaseUser.uid,
      user: null,
      emailVerified: firebaseUser.emailVerified,
      syncError: null,
      loading: true,
    });
    try {
      const { data } = await api.post("/auth/register", {
        name: pendingName.current || firebaseUser.displayName || undefined,
        photoURL: firebaseUser.photoURL || undefined,
      });
      pendingName.current = null;
      if (isCurrent()) {
        setSession((s) => ({ ...s, user: data.user, loading: false }));
      }
    } catch (error) {
      if (isCurrent()) {
        setSession((s) => ({
          ...s,
          syncError: errorMessage(error),
          loading: false,
        }));
      }
    }
  }, []);

  useEffect(() => {
    // Older versions kept these in the browser. Clear them out.
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");

    return onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) sync(firebaseUser);
      else setSession(GUEST);
    });
  }, [sync]);

  const value = useMemo(
    () => ({
      ...session,
      isPremium: Boolean(session.user?.isPremium),
      isAdmin: session.user?.role === "admin",
      isStaff: ["admin", "moderator"].includes(session.user?.role),
      setUser: (user) => setSession((s) => ({ ...s, user })),
      refreshUser: async () => {
        const { data } = await api.get("/auth/me");
        setSession((s) => ({ ...s, user: data.user }));
        return data.user;
      },
      retrySync: () => auth.currentUser && sync(auth.currentUser),
      signIn: (email, password) =>
        signInWithEmailAndPassword(auth, email, password),
      signInWithGoogle: () => signInWithPopup(auth, new GoogleAuthProvider()),
      signUp: async (name, email, password) => {
        pendingName.current = name;
        const { user } = await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        ).catch((error) => {
          pendingName.current = null;
          throw error;
        });
        // The account exists now, so problems here must not look like failure.
        await Promise.allSettled([
          updateProfile(user, { displayName: name }),
          sendEmailVerification(user),
        ]);
      },
      resendVerification: () => sendEmailVerification(auth.currentUser),
      signOut: () => firebaseSignOut(auth),
    }),
    [session, sync],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
