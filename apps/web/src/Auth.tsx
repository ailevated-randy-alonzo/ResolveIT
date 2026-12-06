import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Ticket,
  Headphones,
  CheckCheck,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { register, login } from "../../../packages/shared/src/domain";
import { api, Brand, setToken, useAction, type User } from "./lib";
import { ThemeToggle } from "./theme";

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
          aria-pressed={show}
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
        <Link to="/" className="auth-home" aria-label="ResolveIT home"><Brand /></Link>
        <div className="art-content">
          <span className="auth-kicker">IT service operations</span>
          <h2>
            Report.
            <br />
            Resolve.
            <br />
            <em>Restore.</em>
          </h2>
          <p>One workspace for IT requests, conversations, and resolutions.</p>
          <div className="auth-flow" aria-hidden="true">
            <span className="auth-flow-caption">The support lifecycle</span>
            <div className="auth-flow-step">
              <Ticket />
              <strong>01 / Report</strong>
              <small>Submit a request</small>
            </div>
            <div className="auth-flow-step">
              <Headphones />
              <strong>02 / Resolve</strong>
              <small>Manage the incident</small>
            </div>
            <div className="auth-flow-step">
              <CheckCheck />
              <strong>03 / Restore</strong>
              <small>Confirm resolution</small>
            </div>
          </div>
        </div>
        <small>ResolveIT &nbsp; / &nbsp; Service desk</small>
      </aside>
      <section className="auth-form">
        <div className="auth-inner">
          <div className="mobile-brand">
            <Link to="/" className="auth-home" aria-label="ResolveIT home"><Brand /></Link>
          </div>
          <div className="auth-header">
            <span className="eyebrow">Service desk</span>
            <ThemeToggle />
          </div>
          <h1>{signup ? "Create your account" : "Welcome back"}</h1>
          <p>
            {signup
              ? "Register to submit and track your support requests."
              : "Sign in to your ResolveIT workspace."}
          </p>
          {signup && <div className="auth-access-note"><ShieldCheck size={17} aria-hidden="true"/><span>New accounts are registered as requesters. Staff roles are managed by an administrator.</span></div>}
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
              <small>Use a long, memorable password. The allowed length is 12–72 UTF-8 bytes; spaces are welcome.</small>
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
          <Link to="/" className="auth-return"><ArrowLeft size={15} aria-hidden="true"/> Back to ResolveIT</Link>
        </div>
      </section>
    </main>
  );
}
