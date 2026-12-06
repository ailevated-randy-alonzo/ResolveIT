import { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from "react-router-dom";
import { Account, Empty, ShellSkeleton, State, ToastProvider, api, clearApiCache, setCacheScope, setToken, type User } from "./lib";
import Landing from "./Landing";
import "@fontsource-variable/inter";
import "./styles.css";
import "./styles/theme.css";
import "./styles/auth.css";
import "./styles/landing.css";
import "./styles/cinematic.css";
import { initializeTheme } from "./theme";

initializeTheme();

const Auth = lazy(() => import("./Auth").then(module => ({ default: module.Auth })));
const Workspace = lazy(() => import("./Workspace"));

function NotFound() {
  return <Empty title="Page not found"><Link to="/app/dashboard">Return to overview</Link></Empty>;
}

function App() {
  const loc = useLocation(),
    [user, setUser] = useState<User | null | undefined>(undefined),
    [error, setError] = useState<Error>(),
    [expired, setExpired] = useState(false);

  async function init() {
    setError(undefined);
    try {
      const u = (await api<User>("/auth/me")).data;
      setCacheScope(u.id);
      setUser(u);
    } catch (e) {
      if (e instanceof Error && "status" in e && e.status === 401) {
        setCacheScope("anon");
        setUser(null);
      } else {
        setError(e as Error);
      }
    }
  }

  useEffect(() => {
    void init();
    const off = () => {
      setToken("");
      clearApiCache();
      setCacheScope("anon");
      setUser(null);
      setExpired(true);
    };
    window.addEventListener("expired", off);
    return () => window.removeEventListener("expired", off);
  }, []);

  if (loc.pathname === "/") return <Landing signedIn={Boolean(user)} role={user?.role} />;
  if (error) return <State error={error} retry={() => void init()} />;
  if (user === undefined) {
    return loc.pathname.startsWith("/app") ? <ShellSkeleton /> : <State />;
  }

  const done = (u: User) => {
    clearApiCache();
    setCacheScope(u.id);
    setExpired(false);
    setUser(u);
  };

  const logout = async () => {
    await api("/auth/logout", "POST");
    setToken("");
    clearApiCache();
    setCacheScope("anon");
    setExpired(false);
    setUser(null);
  };

  return (
    <Account.Provider value={user ? { user, update: setUser, logout } : null}>
      <Routes>
        {["login", "register"].map((s) => (
          <Route
            key={s}
            path={"/" + s}
            element={
              user ? (
                <Navigate to="/app/dashboard" replace />
              ) : (
                <Suspense fallback={<State />}>
                  <Auth signup={s === "register"} done={done} expired={expired} />
                </Suspense>
              )
            }
          />
        ))}
        <Route
          path="/app/*"
          element={
            user ? (
              <Suspense fallback={<ShellSkeleton />}>
                <Workspace user={user} logout={logout} />
              </Suspense>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Account.Provider>
  );
}

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <ToastProvider>
      <App />
    </ToastProvider>
  </BrowserRouter>,
);
