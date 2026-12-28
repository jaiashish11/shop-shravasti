import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  getSessionUser,
  login as loginUser,
  signup as signupUser,
  logout as logoutUser,
  updateUser,
  addAddress as addUserAddress,
  removeAddress as removeUserAddress,
  changePassword as changeUserPassword,
  requestPasswordReset as requestPasswordResetUser,
  resetPasswordWithCode as resetPasswordWithCodeUser,
} from '../lib/auth';
import { sendSignupConfirmation } from '../lib/gmailAutomation';
import { sendSignupSMS } from '../lib/smsAutomation';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getSessionUser());

  const signup = useCallback(async (payload) => {
    const nextUser = await signupUser(payload);
    setUser(nextUser);
    // Automatic confirmation from shopshravasti@gmail.com (Google Apps Script/Gmail).
    // Never block account creation if mail fails.
    void sendSignupConfirmation(nextUser).catch((error) => {
      console.warn('Signup confirmation email failed:', error);
    });
    // SMS welcome on the registered mobile number. Never block signup if it fails.
    void sendSignupSMS(nextUser).catch((error) => {
      console.warn('Signup SMS failed:', error);
    });
    return nextUser;
  }, []);

  const login = useCallback(async (payload) => {
    const nextUser = await loginUser(payload);
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(() => {
    logoutUser();
    setUser(null);
  }, []);

  const refresh = useCallback(() => {
    setUser(getSessionUser());
  }, []);

  const updateProfile = useCallback(
    (patch) => {
      if (!user) throw new Error('Please log in.');
      const nextUser = updateUser(user.id, patch);
      setUser(nextUser);
      return nextUser;
    },
    [user],
  );

  const addAddress = useCallback(
    (address) => {
      if (!user) throw new Error('Please log in.');
      const nextUser = addUserAddress(user.id, address);
      setUser(nextUser);
      return nextUser;
    },
    [user],
  );

  const removeAddress = useCallback(
    (addressId) => {
      if (!user) throw new Error('Please log in.');
      const nextUser = removeUserAddress(user.id, addressId);
      setUser(nextUser);
      return nextUser;
    },
    [user],
  );

  const changePassword = useCallback(
    async (currentPassword, nextPassword) => {
      if (!user) throw new Error('Please log in.');
      await changeUserPassword(user.id, currentPassword, nextPassword);
    },
    [user],
  );

  const requestPasswordReset = useCallback(async (identifier) => {
    return requestPasswordResetUser(identifier);
  }, []);

  const resetPasswordWithCode = useCallback(async (payload) => {
    const nextUser = await resetPasswordWithCodeUser(payload);
    setUser(nextUser);
    return nextUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      signup,
      login,
      logout,
      refresh,
      updateProfile,
      addAddress,
      removeAddress,
      changePassword,
      requestPasswordReset,
      resetPasswordWithCode,
    }),
    [
      user,
      signup,
      login,
      logout,
      refresh,
      updateProfile,
      addAddress,
      removeAddress,
      changePassword,
      requestPasswordReset,
      resetPasswordWithCode,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
