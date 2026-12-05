import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Ticket,
  Headphones,
  CheckCheck,
} from "lucide-react";
import { register, login } from "../../../packages/shared/src/domain";
import { api, Brand, setToken, useAction, type User } from "./lib";

export function Password({
  label = "Password",
  name = "password",
  auto = "current-password",
  value,
  onChange,
}: {
  label?: string;
  name?: string;
  auto?: string;
  value?: string;
  onChange?: (val: string) => void;
}) {
  const [show, set] = useState(false);
  return (
    <label>
      {label}
      <span className="password">
        <input
          required
          type={show ? "text" : "password"}
          name={name}
          autoComplete={auto}
          value={value}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        />
        <button
          type="button"
          aria-label={(show ? "Hide " : "Show ") + label.toLowerCase()}
          onClick={() => set(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
      </span>
    </label>
  );
}

export function Auth({
  signup,
  done,
  expired,
}: {
  signup: boolean;
  done: (u: User) => void;
  expired: boolean;
}) {
  const act = useAction(),
    nav = useNavigate(),
    [created, setCreated] = useState(false);
  return (
    <main className="auth">
      <aside className="auth-art">
        <Brand />
        <div className="art-content">
          <div className="route-diagram" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="orbit orbit-three" />
            <span className="node n1">
              <Ticket />
            </span>
            <span className="node n2">
              <Headphones />
            </span>
            <span className="node n3">
              <CheckCheck />
            </span>
            <span className="central">
              <img src="/mark.svg" alt="" />
            </span>
          </div>
          <h2>
            Report.
            <br />
            Resolve.
            <br />
            <em>Restore.</em>
          </h2>
          <p>One workspace for IT requests, conversations, and resolutions.</p>
        </div>
        <small>ResolveIT &nbsp; / &nbsp; Service desk</small>
      </aside>
      <section className="auth-form">
        <div className="auth-inner">
          <div className="mobile-brand">
            <Brand />
          </div>
          <span className="eyebrow">Service desk</span>
          <h1>{signup ? "Create your account" : "Welcome back"}</h1>
          <p>
            {signup
              ? "Register to submit and track your support requests."
              : "Sign in to your ResolveIT workspace."}
          </p>
          {expired && (
            <p role="status" className="alert">
              Your session expired. Please sign in again.
            </p>
          )}
          {created && !signup && (
            <p className="success" role="status">
              Account created. Sign in to continue.
            </p>
          )}
          {act.feedback}
          <form
            key={String(signup)}
            onSubmit={(e) => {
              e.preventDefault();
              const fields = Object.fromEntries(new FormData(e.currentTarget));
              void act.run(async () => {
                const result = (signup ? register : login).safeParse(fields);
                if (!result.success)
                  throw Error(
                    result.error.issues.map((i) => i.message).join(" · "),
                  );
                if (signup) {
                  await api("/auth/register", "POST", result.data);
                  setCreated(true);
                  nav("/login");
                  return;
                }
                const { data } = await api<{ user: User; csrf: string }>(
                  "/auth/login",
                  "POST",
                  result.data,
                );
                setToken(data.csrf);
                done(data.user);
                nav("/app/dashboard", { replace: true });
              });
            }}
          >
            {signup && (
              <label>
                Full name
                <input
                  name="name"
                  autoComplete="name"
                  minLength={2}
                  maxLength={100}
                  required
                />
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="username"
                placeholder="you@example.org"
                maxLength={254}
                required
              />
            </label>
            <Password auto={signup ? "new-password" : "current-password"} />
            {signup && (
              <small>Use 12–72 UTF-8 bytes. Spaces are welcome.</small>
            )}
            <button className="primary wide" disabled={act.busy}>
              {act.busy
                ? "Please wait…"
                : signup
                  ? "Create account"
                  : "Sign in"}
              <ArrowRight />
            </button>
          </form>
          <p className="switch-auth">
            {signup ? "Already registered?" : "New to ResolveIT?"}{" "}
            <Link to={signup ? "/login" : "/register"}>
              {signup ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
