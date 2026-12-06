import {
  useCallback,
  useEffect,
  useState,
  createContext,
  useContext,
} from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Inbox,
  LoaderCircle,
  X,
} from "lucide-react";
import {
  statusNames,
  priorityNames,
  type Role,
  type Priority,
  type Status,
  type Level,
} from "../../../packages/shared/src/workflow";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
};
export type Person = { id: string; name: string };
export type Category = Person & {
  isActive: boolean;
  description: string | null;
};
export type Row = {
  id: string;
  reference: string;
  subject: string;
  category: Person;
  impact: Level;
  urgency: Level;
  priority: Priority;
  status?: Status;
  assignee?: Person | null;
  createdAt: string;
  updatedAt?: string;
};
export type Detail = Row & {
  status: Status;
  requester: Person;
  requesterId: string;
  assigneeId: string | null;
  categoryId: string;
  description: string;
  version: number;
  archivedAt: string | null;
  resolutionSummary: string | null;
  permissions: { edit: boolean; internal: boolean; transitions: Status[] };
};
type ArticleBase = {
  id: string;
  title: string;
  category: Person;
  author: Person;
  status: "PUBLISHED" | "DRAFT";
  publishedAt: string | null;
  updatedAt: string;
};

export type ArticleSummary = ArticleBase & {
  excerpt: string;
};

export type Article = ArticleBase & {
  body: string;
  categoryId: string;
  authorId: string;
};
export type Meta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};
export type Envelope<T> = { data: T; meta?: Meta; unread?: number };

let csrf = "",
  pendingToken: Promise<string> | undefined,
  cacheScope = "anon";

const CACHE_TTL_MS = 15_000;
const readCache = new Map<string, { at: number; value: Envelope<unknown> }>();
const inflight = new Map<string, Promise<Envelope<unknown>>>();

export function setCacheScope(scope: string) {
  if (cacheScope !== scope) {
    readCache.clear();
    inflight.clear();
    cacheScope = scope;
  }
}

export function clearApiCache() {
  readCache.clear();
  inflight.clear();
}

export function notifyNotificationsChanged() {
  window.dispatchEvent(new Event("notifications-changed"));
}

async function getToken() {
  if (csrf) return csrf;
  pendingToken ??= fetch("/api/v1/auth/csrf")
    .then(async (r) => {
      if (!r.ok) throw Error("The service desk is unavailable.");
      return (await r.json()).data.token as string;
    })
    .finally(() => {
      pendingToken = undefined;
    });
  csrf = await pendingToken;
  return csrf;
}

export function setToken(token: string) {
  csrf = token;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<Envelope<T>> {
  const init: RequestInit = { method, signal, credentials: "same-origin" };
  if (method !== "GET") {
    init.headers = {
      "Content-Type": "application/json",
      "X-CSRF-Token": await getToken(),
    };
    init.body = JSON.stringify(body ?? {});
  }
  const response = await fetch("/api/v1" + path, init);
  if (response.status === 204) {
    if (method !== "GET") readCache.clear();
    return { data: undefined as T };
  }
  const json = await response.json();
  if (!response.ok) {
    if (json.error?.code === "CSRF") csrf = "";
    if (
      response.status === 401 &&
      path !== "/auth/login" &&
      location.pathname.startsWith("/app")
    ) {
      clearApiCache();
      window.dispatchEvent(new Event("expired"));
    }
    throw new ApiError(
      response.status,
      json.error?.message ?? "Service unavailable.",
    );
  }
  if (method !== "GET") {
    readCache.clear();
  }
  return json;
}

async function fetchDeduplicated<T>(
  path: string,
  bypassCache: boolean,
): Promise<Envelope<T>> {
  const key = cacheScope + ":" + path;
  if (!bypassCache) {
    const cached = readCache.get(key);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
      return cached.value as Envelope<T>;
    }
  }
  const existing = inflight.get(key);
  if (existing && !bypassCache) {
    return existing as Promise<Envelope<T>>;
  }
  const req = api<T>(path, "GET")
    .then((res) => {
      readCache.set(key, { at: Date.now(), value: res as Envelope<unknown> });
      return res;
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, req as Promise<Envelope<unknown>>);
  return req;
}

export function useData<T>(url: string | null) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    url: string;
    revision: number;
    value?: Envelope<T>;
    error?: Error;
  }>(() => {
    if (!url) return { url: "", revision: 0 };
    const cached = readCache.get(cacheScope + ":" + url);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
      return {
        url,
        revision: 0,
        value: cached.value as Envelope<T>,
      };
    }
    return { url: "", revision: 0 };
  });

  useEffect(() => {
    if (!url) return;
    let active = true;
    const bypass = revision > 0;
    fetchDeduplicated<T>(url, bypass)
      .then((value) => {
        if (active) setResult({ url, revision, value });
      })
      .catch((error: Error) => {
        if (active) setResult({ url, revision, error });
      });
    return () => {
      active = false;
    };
  }, [url, revision]);

  const current =
    result.url === url && result.revision === revision ? result : undefined;
  return {
    data: current?.value?.data,
    meta: current?.value?.meta,
    unread: current?.value?.unread,
    error: current?.error,
    loading: Boolean(url) && !current,
    refresh: useCallback(() => setRevision((v) => v + 1), []),
  };
}

export function useDebouncedValue<T>(value: T, delayMs = 200): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

type ToastItem = { id: number; kind: "success" | "error"; message: string };
const ToastContext = createContext<{
  push: (kind: "success" | "error", message: string) => void;
}>({ push: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((kind: "success" | "error", message: string) => {
    if (!message.trim()) return;
    setItems((prev) => {
      if (prev.some((t) => t.kind === kind && t.message === message)) {
        return prev;
      }
      const id = Date.now() + Math.random();
      window.setTimeout(() => {
        setItems((curr) => curr.filter((t) => t.id !== id));
      }, 4500);
      return [...prev.slice(-2), { id, kind, message }];
    });
  }, []);

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      {items.length > 0 && (
        <div
          className="toast-stack"
          role="region"
          aria-label="Status notifications"
        >
          {items.map((t) => (
            <div
              key={t.id}
              className={"toast " + t.kind}
              role={t.kind === "error" ? "alert" : "status"}
            >
              {t.kind === "error" ? (
                <AlertCircle size={17} />
              ) : (
                <CheckCircle2 size={17} />
              )}
              <span>{t.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() =>
                  setItems((curr) => curr.filter((x) => x.id !== t.id))
                }
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export function useAction() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  const toast = useToast();
  async function run(fn: () => Promise<void>, message = "") {
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await fn();
      if (message) {
        setSuccess(message);
        toast.push("success", message);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Request failed.";
      setError(msg);
      toast.push("error", msg);
    } finally {
      setBusy(false);
    }
  }
  return {
    busy,
    run,
    clear: () => {
      setError("");
      setSuccess("");
    },
    feedback: (
      <>
        {error && (
          <div className="alert" role="alert">
            <AlertCircle size={18} />
            {error}
          </div>
        )}
        {success && (
          <p className="success" role="status">
            {success}
          </p>
        )}
      </>
    ),
  };
}

export const Account = createContext<{
  user: User;
  update: (u: User) => void;
  logout: () => Promise<void>;
} | null>(null);

export function useAccount() {
  const a = useContext(Account);
  if (!a) throw Error("Account required");
  return a;
}

export const query = (values: Record<string, string | number | undefined>) =>
  new URLSearchParams(
    Object.entries(values)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => [k, String(v)]),
  ).toString();

export const day = (s: string) =>
  new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(new Date(s));

export const time = (s: string) =>
  new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila",
  }).format(new Date(s));

export function initials(fullName: string) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function extractExcerpt(body: string, maxLength = 140) {
  const clean = body
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^#{1,6}\s+/, "")
        .replace(/^[-*]\s+/, "")
        .replace(/^\d+\.\s+/, "")
        .replace(/`([^`]+)`/g, "$1")
        .trim(),
    )
    .filter(
      (line) =>
        line.length > 0 &&
        !/^(symptoms|before you start|prerequisites|troubleshooting steps|verify the fix|when to escalate)$/i.test(
          line,
        ),
    )
    .join(" ");
  if (clean.length <= maxLength) return clean;
  return clean.slice(0, maxLength).trimEnd() + "…";
}

export function Brand() {
  return (
    <span className="brand">
      <img src="/mark.svg" alt="" />
      <span className="brand-text">
        Resolve<span>IT</span>
      </span>
    </span>
  );
}

export function State({ error, retry }: { error?: Error; retry?: () => void }) {
  return (
    <section className="state" role={error ? "alert" : "status"}>
      <span className={"state-icon" + (error ? " error" : "")}>
        {error ? <AlertCircle /> : <LoaderCircle className="spin" />}
      </span>
      <strong>{error ? error.message : "Loading…"}</strong>
      {error && retry && (
        <button type="button" onClick={retry}>
          Try again
        </button>
      )}
    </section>
  );
}

export function ShellSkeleton() {
  return (
    <div
      className="shell-skeleton"
      role="status"
      aria-label="Loading workspace"
    >
      <div className="shell-skeleton-side" aria-hidden="true">
        <div className="shell-skeleton-bar" style={{ width: "60%", height: 26 }} />
        <div className="shell-skeleton-bar" style={{ width: "85%", height: 34 }} />
        <div className="shell-skeleton-bar" style={{ width: "78%", height: 34 }} />
        <div className="shell-skeleton-bar" style={{ width: "82%", height: 34 }} />
      </div>
      <div className="shell-skeleton-main" aria-hidden="true">
        <div className="skeleton-line lg" style={{ width: "260px" }} />
        <div className="skeleton-line sm" style={{ width: "340px" }} />
        <div className="panel skeleton-panel">
          <div className="skeleton-line" style={{ width: "45%" }} />
          <div className="skeleton-line" style={{ width: "90%" }} />
          <div className="skeleton-line" style={{ width: "72%" }} />
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard metrics">
      <div className="stats" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <div className="stat" key={n}>
            <div className="skeleton-block" style={{ width: 38, height: 38 }} />
            <div style={{ flex: 1, gap: 8 }}>
              <div className="skeleton-line sm" style={{ width: "60%" }} />
              <div className="skeleton-line lg" style={{ width: "40%" }} />
            </div>
          </div>
        ))}
      </div>
      <div className="charts" aria-hidden="true">
        <div className="panel skeleton-panel">
          <div className="skeleton-line" style={{ width: "35%" }} />
          <div className="skeleton-block" style={{ height: 146 }} />
        </div>
        <div className="panel skeleton-panel">
          <div className="skeleton-line" style={{ width: "45%" }} />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading records">
      {Array.from({ length: rows }, (_, i) => (
        <div className="skeleton-row" key={i} aria-hidden="true">
          <div className="skeleton-line" />
          <div className="skeleton-line" style={{ width: "70%" }} />
          <div className="skeleton-line" style={{ width: "65%" }} />
          <div className="skeleton-line" style={{ width: "60%" }} />
        </div>
      ))}
    </div>
  );
}

export function KnowledgeSkeleton() {
  return (
    <div
      className="article-grid"
      role="status"
      aria-label="Loading knowledge articles"
    >
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <div className="article-card" key={n} aria-hidden="true">
          <div className="article-card-top">
            <div className="skeleton-block" style={{ width: 38, height: 38 }} />
            <div className="skeleton-line sm" style={{ width: 90 }} />
          </div>
          <div
            className="skeleton-line lg"
            style={{ width: "85%", marginBottom: 10 }}
          />
          <div className="skeleton-line sm" style={{ marginBottom: 6 }} />
          <div
            className="skeleton-line sm"
            style={{ width: "75%", marginBottom: 16 }}
          />
          <div className="skeleton-line sm" style={{ width: "40%" }} />
        </div>
      ))}
    </div>
  );
}

export function ArticleSkeleton() {
  return (
    <div
      className="article-layout"
      role="status"
      aria-label="Loading knowledge article"
    >
      <div className="skeleton-line sm" style={{ width: 120, marginBottom: 14 }} />
      <div className="skeleton-line lg" style={{ width: "65%", marginBottom: 8 }} />
      <div className="skeleton-line sm" style={{ width: "40%", marginBottom: 20 }} />
      <div className="panel skeleton-panel" aria-hidden="true">
        <div className="skeleton-line" style={{ width: "30%" }} />
        <div className="skeleton-line" />
        <div className="skeleton-line" />
        <div className="skeleton-line" style={{ width: "80%" }} />
        <div className="skeleton-line" style={{ width: "45%", marginTop: 10 }} />
        <div className="skeleton-line" />
        <div className="skeleton-line" style={{ width: "72%" }} />
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading ticket details">
      <div className="skeleton-line sm" style={{ width: 100, marginBottom: 12 }} />
      <div className="skeleton-line lg" style={{ width: "55%", marginBottom: 20 }} />
      <div className="detail-grid" aria-hidden="true">
        <div className="panel skeleton-panel">
          <div className="skeleton-line" style={{ width: "35%" }} />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
          <div className="skeleton-line" style={{ width: "78%" }} />
        </div>
        <div className="panel skeleton-panel">
          <div className="skeleton-line" style={{ width: "50%" }} />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
          <div className="skeleton-line" />
        </div>
      </div>
    </div>
  );
}

export function Empty({
  title = "No records found",
  children,
}: {
  title?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="state">
      <span className="state-icon" aria-hidden="true">
        <Inbox />
      </span>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}

export function Pager({
  meta,
  set,
}: {
  meta?: Meta;
  set: (p: number) => void;
}) {
  return meta && meta.totalPages > 1 ? (
    <nav className="pager" aria-label="Pagination">
      <button
        type="button"
        aria-label="Previous page"
        disabled={meta.page <= 1}
        onClick={() => set(meta.page - 1)}
      >
        <ChevronLeft />
      </button>
      <span>
        Page {meta.page} of {meta.totalPages}
      </span>
      <button
        type="button"
        aria-label="Next page"
        disabled={meta.page >= meta.totalPages}
        onClick={() => set(meta.page + 1)}
      >
        <ChevronRight />
      </button>
    </nav>
  ) : null;
}

export function PriorityChip({ value }: { value: Priority }) {
  return (
    <span className={"chip " + value}>
      <i aria-hidden="true" /> {value} {priorityNames[value]}
    </span>
  );
}

export function StatusChip({ value }: { value: Status }) {
  return (
    <span className={"chip " + value}>
      <i aria-hidden="true" />
      {statusNames[value]}
    </span>
  );
}

export function Header({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="pagehead">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </header>
  );
}

export function TicketTable({
  rows,
  queue = false,
  filtered = false,
  onClaim,
  busy = false,
  returnTo,
}: {
  rows: Row[];
  queue?: boolean;
  filtered?: boolean;
  onClaim?: (id: string) => void;
  busy?: boolean;
  returnTo?: string;
}) {
  return rows.length ? (
    <div className="tablewrap ticket-table" data-queue={queue}>
      <table aria-label={queue ? "Unassigned ticket queue" : "Support tickets"}>
        <thead>
          <tr>
            <th scope="col">Ticket</th>
            <th scope="col">Priority</th>
            <th scope="col">{queue ? "Category" : "Status"}</th>
            <th scope="col">{queue ? "Received" : "Assignee"}</th>
            {queue && <th scope="col">Action</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <span className="ref ticket-reference">{r.reference}</span>
                {queue ? (
                  <strong>{r.subject}</strong>
                ) : (
                  <Link
                    className="subject"
                    to={"/app/tickets/" + r.id}
                    state={returnTo ? { from: returnTo } : undefined}
                  >
                    {r.subject}
                  </Link>
                )}
                {queue ? (
                  <small>
                    Impact {r.impact.toLowerCase()} · Urgency{" "}
                    {r.urgency.toLowerCase()}
                  </small>
                ) : (
                  <small className="ticket-context"><span>{r.category.name}</span>{r.updatedAt && <span className="ticket-updated"> · Updated {day(r.updatedAt)}</span>}</small>
                )}
              </td>
              <td>
                <PriorityChip value={r.priority} />
              </td>
              <td>
                {queue ? r.category.name : <StatusChip value={r.status!} />}
              </td>
              <td>
                <span className="mobile-field">
                  {queue ? "Received" : "Assignee"} ·{" "}
                </span>
                {queue ? (
                  day(r.createdAt)
                ) : r.assignee ? (
                  <span className="table-assignee"><span className="assignee-avatar" aria-hidden="true">{initials(r.assignee.name)}</span><span>{r.assignee.name}</span></span>
                ) : (
                  <span className="unassigned-pill">Unassigned</span>
                )}
              </td>
              {queue && (
                <td>
                  <button
                    type="button"
                    className="btn-sm"
                    disabled={busy}
                    onClick={() => onClaim?.(r.id)}
                  >
                    Claim
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty title={filtered ? "No tickets match your filters" : queue ? "The queue is clear" : "No tickets found"}>
      {filtered
        ? "Remove a filter or clear all filters to broaden your results."
        : queue
          ? "No unassigned open requests are available to claim."
          : "There are no tickets in this view."}
    </Empty>
  );
}

export function flags<T>(
  label: string,
  values: readonly T[],
  name: (v: T) => string = String,
) {
  return (
    <>
      <option value="">{label}</option>
      {values.map((v) => (
        <option key={String(v)} value={String(v)}>
          {name(v)}
        </option>
      ))}
    </>
  );
}
