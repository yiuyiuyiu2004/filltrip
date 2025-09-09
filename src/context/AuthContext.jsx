import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth } from './firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile, GoogleAuthProvider, FacebookAuthProvider, signInWithPopup, fetchSignInMethodsForEmail, getAdditionalUserInfo, deleteUser, signInWithRedirect,  getRedirectResult
} from 'firebase/auth';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signup = async ({ email, password, fullName, username }) => {
    try {
      const methods = await fetchSignInMethodsForEmail(auth, email);
      if (methods.length > 0) {
        return { success: false, error: "An account with this email already exists." };
      }

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await updateProfile(user, {
        displayName: fullName || username
      });

      return { success: true, user };
    } catch (error) {
      if (error.code === 'auth/email-already-in-use') {
        return { success: false, error: "An account with this email already exists." };
      }
      return { success: false, error: error.message };
    }
  };

  const login = async ({ email, password }) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return { success: true, user: userCredential.user };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // --- GOOGLE AUTH ---
  const signupWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const info = getAdditionalUserInfo(result);

      if (!info.isNewUser) {
        await signOut(auth);
        return { success: false, error: "An account with this email already exists. Please log in instead." };
      }

      return { success: true, user };
    } catch (error) {
      if (error.code === 'auth/popup-closed-by-user') {
        return { success: false, error: "Google sign-up was canceled." };
      } else if (error.code === 'auth/account-exists-with-different-credential') {
        return { success: false, error: "An account already exists with the same email address but different sign-in credentials." };
      } else {
        return { success: false, error: error.message };
      }
    }
  };

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const info = getAdditionalUserInfo(result);

      if (info.isNewUser) {
        await deleteUser(user);
        return { 
          success: false, 
          error: "No account found with this Google email. Please sign up first." 
        };
      }

      return { success: true, user };

    } catch (error) {
      if (error.code === 'auth/popup-closed-by-user') {
        return { success: false, error: "Google sign-in was canceled." };
      } else if (error.code === 'auth/account-exists-with-different-credential') {
        return { success: false, error: "An account already exists with the same email address but different sign-in credentials." };
      } else {
        return { success: false, error: error.message };
      }
    }
  };

  // --- FACEBOOK AUTH ---
  const signupWithFacebook = async () => {
  try {
      const provider = new FacebookAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const info = getAdditionalUserInfo(result);

      // If the account already exists -> block sign up
      if (!info.isNewUser) {
        await signOut(auth);
        return { success: false, error: "An account with this email already exists. Please log in instead." };
      }

      // ✅ This is a brand-new Facebook account -> allow signup
      return { success: true, user };

    } catch (error) {
      if (error.code === 'auth/popup-closed-by-user') {
        return { success: false, error: "Facebook sign-up was canceled." };
      } else if (error.code === 'auth/account-exists-with-different-credential') {
        return { success: false, error: "An account already exists with the same email address but different sign-in credentials." };
      } else {
        return { success: false, error: error.message };
      }
    }
  };

const loginWithFacebook = async () => {
  try {
    const provider = new FacebookAuthProvider();

    // Remove auth_type or display parameters — let Facebook decide
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    const info = getAdditionalUserInfo(result);

    if (info.isNewUser) {
      await deleteUser(user);
      await signOut(auth);
      return {
        success: false,
        error: "No account found with this Facebook email. Please sign up first."
      };
    }

    return { success: true, user };

  } catch (error) {
    if (error.code === 'auth/popup-closed-by-user') {
      return { success: false, error: "Facebook login canceled." };
    } else if (error.code === 'auth/account-exists-with-different-credential') {
      return { success: false, error: "An account already exists with the same email but different credentials." };
    } else {
      return { success: false, error: error.message };
    }
  }
};

  const logout = () => signOut(auth);

  const value = {
    currentUser,
    signup,
    signupWithGoogle,
    signupWithFacebook,
    login,
    loginWithGoogle,
    loginWithFacebook,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
