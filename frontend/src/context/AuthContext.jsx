import { createContext, useContext, useEffect, useState } from "react";
import api from "../api";
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem("hospital_token");
    if (!token) { setLoading(false); return; }
    api.get("/auth/me").then(({ data }) => setUser(data.user))
      .catch(() => localStorage.removeItem("hospital_token"))
      .finally(() => setLoading(false));
  }, []);
  const setSession = (token, authenticatedUser) => {
    localStorage.setItem("hospital_token", token);
    setUser(authenticatedUser);
  };
  const logout = () => { localStorage.removeItem("hospital_token"); setUser(null); };
  return <AuthContext.Provider value={{ user, loading, setSession, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
