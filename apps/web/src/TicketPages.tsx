import { useEffect, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Plus,
  Search,
  ArrowLeft,
  MessageSquare,
  History,
  LockKeyhole,
  Pencil,
  UserRound,
  ArrowRight,
  Archive,
  ArchiveRestore,
  List,
  AlignJustify,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  BookOpen,
  X,
} from "lucide-react";
import {
  levels,
  priorities,
  priorityNames,
  statuses,
  statusNames,
  ticketInput,
  priority,
  type Level,
  type Status,
} from "../../../packages/shared/src/domain";
import {
  api,
  flags,
  Header,
  State,
  Pager,
  TicketTable,
  StatusChip,
  PriorityChip,
  Empty,
  TableSkeleton,
  DetailSkeleton,
  useAction,
  useAccount,
  useData,
  time,
  initials,
  type Row,
  type Detail,
  type Person,
  type User,
  type Category,
} from "./lib";

export function useOptions<T>(path: string | null) {
  const [out, set] = useState<{ path: string; rows?: T[]; error?: Error }>();
  useEffect(() => {
    if (!path) return;
    const c = new AbortController();
    async function run(p: string) {
      const rows: T[] = [];
      let page = 1;
      while (!c.signal.aborted) {
        const res = await api<T[]>(
          p + (p.includes("?") ? "&" : "?") + "pageSize=100&page=" + page,
          "GET",
          undefined,
          c.signal,
        );
        rows.push(...res.data);
        if (page >= (res.meta?.totalPages ?? 1)) break;
        page++;
      }
      if (!c.signal.aborted) set({ path: p, rows });
    }
    run(path).catch((error: Error) => {
      if (!c.signal.aborted) set({ path, error });
    });
    return () => c.abort();
  }, [path]);
  return out?.path === path ? out : undefined;
}

export function Dialog({
  title,
  description,
  dirty = false,
  close,
  children,
}: {
  title: string;
  description?: string;
  dirty?: boolean;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    const el = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    el?.showModal();
    return () => {
      el?.close();
      previous?.focus?.();
    };
  }, []);

  const requestClose = () => {
    if (dirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    close();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      aria-describedby={description ? "dialog-desc" : undefined}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
    >
      <div className="dialog-head">
        <div>
          <h2 id="dialog-title">{title}</h2>
          {description && <p id="dialog-desc">{description}</p>}
        </div>
        <button
          type="button"
          onClick={requestClose}
          aria-label="Close dialog"
        >
          ×
        </button>
      </div>
      {confirmDiscard && (
        <div className="discard-guard" role="alert">
          <span>You have unsaved changes. Discard them and close?</span>
          <div className="actions">
            <button
              type="button"
              className="btn-sm"
              onClick={() => setConfirmDiscard(false)}
            >
              Keep editing
            </button>
            <button
              type="button"
              className="btn-sm danger-btn"
              onClick={close}
            >
              Discard changes
            </button>
          </div>
        </div>
      )}
      {children}
    </dialog>
  );
}

function formatEventKey(key: string) {
  const labels: Record<string, string> = {
    status: "Status",
    resolutionSummary: "Resolution summary",
    reason: "Reason",
    assigneeId: "Assignee",
    priority: "Priority",
    categoryId: "Category",
    subject: "Subject",
  };
  return labels[key] ?? key;
}

export function TicketList() {
  const { user } = useAccount(),
    [params, setParams] = useSearchParams(),
    scope = params.get("scope") || "default";
  const filters = Object.fromEntries(params);
  const searchText = filters.q || "";
  const [density, setDensity] = useState<"compact" | "comfortable">("compact");

  const result = useData<Row[]>("/tickets?" + params),
    cats = useOptions<Category>("/categories"),
    techs = useOptions<User>(
      user.role === "ADMIN" ? "/users?role=TECHNICIAN" : null,
    ),
    act = useAction(),
    nav = useNavigate();

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  const activeFilters = [
    { key: "q", value: filters.q, label: "Search: " + searchText },
    { key: "status", value: filters.status, label: "Status: " + (filters.status === "OPEN_WORK" ? "Open work" : filters.status === "COMPLETED" ? "Resolved or closed" : statusNames[filters.status as Status] || filters.status) },
    { key: "priority", value: filters.priority, label: "Priority: " + (priorities.includes(filters.priority as typeof priorities[number]) ? filters.priority + " " + priorityNames[filters.priority as typeof priorities[number]] : filters.priority) },
    { key: "categoryId", value: filters.categoryId, label: "Category: " + (cats?.rows?.find(c=>c.id===filters.categoryId)?.name || "Selected category") },
    { key: "assigneeId", value: filters.assigneeId, label: "Assignee: " + (filters.assigneeId === "none" ? "Unassigned" : techs?.rows?.find(u=>u.id===filters.assigneeId)?.name || "Selected assignee") },
  ].filter(item=>Boolean(item.value));
  const clearFilters = () => setParams(scope === "default" ? {} : { scope });
  const meta = result.meta;
  const firstRecord = meta && meta.total > 0 ? (meta.page - 1) * meta.pageSize + 1 : 0;
  const lastRecord = meta ? Math.min(meta.page * meta.pageSize, meta.total) : 0;

  const title =
    scope === "queue"
      ? "Unassigned queue"
      : scope === "archived"
        ? "Archived tickets"
        : scope === "mine" || user.role === "REQUESTER"
          ? "My requests"
          : user.role === "ADMIN"
            ? "All tickets"
            : "My work";

  const returnTo =
    "/app/tickets" + (params.toString() ? "?" + params.toString() : "");

  return (
    <>
      <Header
        title={title}
        sub={
          scope === "queue"
            ? "Claim an open ticket to begin working on it."
            : "Search and track service desk requests."
        }
        action={
          <Link className="primary button" to="/app/tickets/new">
            <Plus />
            New ticket
          </Link>
        }
      />
      {act.feedback}
      <section className="panel ticket-workspace" data-density={density} aria-label="Ticket management">
        <div className="ticket-view-toolbar">
        {user.role === "ADMIN" ? (
          <div className="tabs">
            <Link
              className={scope !== "archived" ? "selected" : ""}
              aria-current={scope !== "archived" ? "page" : undefined}
              to="/app/tickets"
            >
              Current
            </Link>
            <Link
              className={scope === "archived" ? "selected" : ""}
              aria-current={scope === "archived" ? "page" : undefined}
              to="?scope=archived"
            >
              Archived
            </Link>
          </div>
        ) : <span className="ticket-view-label">{scope === "queue" ? "Available to claim" : "Your ticket workspace"}</span>}
        <div className="ticket-density" role="group" aria-label="Ticket row density">
          <button type="button" aria-label="Compact rows" title="Compact rows" aria-pressed={density==="compact"} onClick={()=>setDensity("compact")}><AlignJustify size={16} aria-hidden="true"/></button>
          <button type="button" aria-label="Comfortable rows" title="Comfortable rows" aria-pressed={density==="comfortable"} onClick={()=>setDensity("comfortable")}><List size={16} aria-hidden="true"/></button>
        </div></div>
        <div className="filters ticket-filters" role="group" aria-label="Search and filter tickets">
          <label className="search">
            <Search aria-hidden="true" />
            <input
              aria-label="Search tickets"
              placeholder="Search reference or subject"
              value={searchText}
              onChange={(e) => set("q", e.target.value)}
            />
            {searchText && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => {

                  set("q", "");
                }}
              >
                <X size={15} />
              </button>
            )}
          </label>
          {scope !== "queue" && (
            <select
              aria-label="Filter status"
              value={filters.status || ""}
              onChange={(e) => set("status", e.target.value)}
            >
              {flags("All statuses", statuses, (s) => statusNames[s])}
              <optgroup label="Status groups">
                <option value="OPEN_WORK">Open work</option>
                <option value="COMPLETED">Resolved or closed</option>
              </optgroup>
            </select>
          )}
          <select
            aria-label="Filter priority"
            value={filters.priority || ""}
            onChange={(e) => set("priority", e.target.value)}
          >
            {flags("All priorities", priorities, p=>p + " " + priorityNames[p])}
          </select>
          <select
            aria-label="Filter category"
            value={filters.categoryId || ""}
            onChange={(e) => set("categoryId", e.target.value)}
          >
            <option value="">All categories</option>
            {cats?.rows?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {user.role === "ADMIN" && (
            <select
              aria-label="Filter assignee"
              value={filters.assigneeId || ""}
              onChange={(e) => set("assigneeId", e.target.value)}
            >
              <option value="">All assignees</option>
              <option value="none">Unassigned</option>
              {techs?.rows?.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}
          <select
            aria-label="Sort tickets"
            value={filters.sort || "newest"}
            onChange={(e) => set("sort", e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="priority">Highest priority</option>
            <option value="updated">Recently updated</option>
          </select>
          <button
            type="button"
            className="btn-sm"
            onClick={clearFilters}
          >
            <RotateCcw size={14} aria-hidden="true"/> Clear filters
          </button>
        </div>
        {(cats?.error || techs?.error) && (
          <State error={cats?.error || techs?.error} />
        )}
        {activeFilters.length > 0 && <div className="ticket-active-filters" role="group" aria-label="Active ticket filters"><strong>Active filters</strong>{activeFilters.map(item=><button key={item.key} type="button" aria-label={"Remove " + item.label} onClick={()=>set(item.key,"")}><span>{item.label}</span><X size={14} aria-hidden="true"/></button>)}</div>}
        <div className="list-caption ticket-results">
          <span role="status">{meta ? <><strong>{meta.total} {meta.total === 1 ? "ticket" : "tickets"}</strong>{meta.total > 0 && <span className="ticket-result-range"> · Showing {firstRecord}–{lastRecord}</span>}</> : result.error ? "Unable to load tickets" : "Loading tickets…"}</span>
          <span className="ticket-view-scope">{scope === "archived" ? "Archived records" : scope === "queue" ? "Unassigned open requests" : "Current records"}</span>
        </div>
        {result.error ? (
          <State error={result.error} retry={result.refresh} />
        ) : result.data ? (
          <TicketTable
            rows={result.data}
            filtered={activeFilters.length > 0}
            queue={scope === "queue"}
            busy={act.busy}
            returnTo={returnTo}
            onClaim={(id) =>
              void act.run(async () => {
                await api("/tickets/" + id + "/claim", "POST");
                nav("/app/tickets/" + id);
              }, "Ticket claimed.")
            }
          />
        ) : (
          <TableSkeleton rows={6} />
        )}
        <Pager meta={result.meta} set={(p) => set("page", String(p))} />
      </section>
    </>
  );
}

function TicketForm({
  ticket,
  done,
  onCancel,
  onDirty,
}: {
  ticket?: Detail;
  done: (id: string) => void;
  onCancel?: () => void;
  onDirty?: () => void;
}) {
  const cats = useOptions<Category>("/categories"),
    act = useAction(),
    [impact, setImpact] = useState<Level>(ticket?.impact ?? "MEDIUM"),
    [urgency, setUrgency] = useState<Level>(ticket?.urgency ?? "MEDIUM");

  return (
    <form
      onChange={() => onDirty?.()}
      onSubmit={(e) => {
        e.preventDefault();
        const fields = Object.fromEntries(new FormData(e.currentTarget));
        void act.run(
          async () => {
            const data = ticketInput.parse(fields);
            if (ticket) {
              await api("/tickets/" + ticket.id, "PATCH", {
                ...data,
                version: ticket.version,
              });
              done(ticket.id);
            } else {
              done((await api<Row>("/tickets", "POST", data)).data.id);
            }
          },
          ticket ? "Ticket updated." : "Ticket submitted.",
        );
      }}
    >
      {act.feedback}
      <label>
        Subject
        <input
          name="subject"
          required
          minLength={5}
          maxLength={150}
          defaultValue={ticket?.subject}
          placeholder="Summarize the issue"
        />
      </label>
      <label>
        Category
        <select
          key={cats?.rows ? "ready" : "loading"}
          name="categoryId"
          defaultValue={ticket?.categoryId || ""}
          required
        >
          <option value="">Select category</option>
          {ticket && !cats?.rows?.some((c) => c.id === ticket.categoryId) && (
            <option value={ticket.categoryId}>{ticket.category.name}</option>
          )}
          {cats?.rows?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {cats?.error && <State error={cats.error} />}
      <label>
        Description
        <textarea
          name="description"
          required
          minLength={10}
          maxLength={5000}
          rows={5}
          defaultValue={ticket?.description}
          placeholder="What happened, and what were you trying to do?"
        />
      </label>
      <div className="two">
        <label>
          Impact
          <select
            name="impact"
            aria-label="Impact"
            value={impact}
            onChange={(e) => {
              setImpact(e.target.value as Level);
              onDirty?.();
            }}
          >
            {levels.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Urgency
          <select
            name="urgency"
            aria-label="Urgency"
            value={urgency}
            onChange={(e) => {
              setUrgency(e.target.value as Level);
              onDirty?.();
            }}
          >
            {levels.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="priority-preview">
        <div><strong>Calculated priority</strong><small>Based on impact and urgency</small></div>
        <PriorityChip value={priority(impact, urgency)} />
      </div>
      <div className={ticket ? "dialog-actions" : "actions"}>
        {ticket && onCancel && (
          <button type="button" onClick={onCancel} disabled={act.busy}>
            Cancel
          </button>
        )}
        <button className="primary" disabled={act.busy || !cats?.rows}>
          {ticket ? "Save changes" : "Submit ticket"}
        </button>
        {!ticket && (
          <Link className="button" to="/app/tickets">
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}

export function NewTicket() {
  const nav = useNavigate();
  return (
    <>
      <Link className="back" to="/app/tickets">
        <ArrowLeft />
        Tickets
      </Link>
      <Header
        title="New ticket"
        sub="Tell the service desk what you need help with."
      />
      <div className="guided-form-layout">
        <section className="panel form-panel guided-form">
          <div className="form-section-title"><MessageSquare aria-hidden="true"/><div><h2>Request information</h2><p>Describe the issue and its effect on your work.</p></div></div>
          <TicketForm done={(id) => nav("/app/tickets/" + id)} />
        </section>
        <aside className="panel guided-form-aside" aria-label="Ticket submission guidance">
          <div className="guidance-heading"><BookOpen aria-hidden="true"/><h2>Write a useful request</h2></div>
          <ol className="guidance-steps"><li><strong>Describe the symptoms</strong><span>Include the affected application or device, error message and what you expected.</span></li><li><strong>Set the impact and urgency</strong><span>Impact describes who is affected; urgency describes how quickly help is needed.</span></li><li><strong>Review and submit</strong><span>The priority is calculated from both selections. You can track the request after submitting.</span></li></ol>
          <div className="guidance-note"><ShieldCheck size={17} aria-hidden="true"/><span>Never include passwords, private keys or other confidential credentials.</span></div>
          <Link className="guidance-link" to="/app/knowledge">Explore troubleshooting guides <ArrowRight size={15} aria-hidden="true"/></Link>
        </aside>
      </div>
    </>
  );
}

type Comment = {
  id: string;
  author: Person;
  body: string;
  visibility: "PUBLIC" | "INTERNAL";
  createdAt: string;
};
type TicketEvent = {
  id: string;
  actor: Person;
  eventType: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  createdAt: string;
};

function Conversation({ t }: { t: Detail }) {
  const [tab, setTab] = useState("Conversation"),
    [pg, setPg] = useState(1),
    history = tab === "Timeline",
    internal = tab === "Internal notes",
    [body, setBody] = useState(""),
    act = useAction();

  const url = "/tickets/" + t.id,
    comments = useData<Comment[]>(
      history
        ? null
        : url +
            "/comments?page=" +
            pg +
            "&visibility=" +
            (internal ? "INTERNAL" : "PUBLIC"),
    ),
    events = useData<TicketEvent[]>(
      history ? url + "/events?page=" + pg : null,
    ),
    current = history ? events : comments;

  return (
    <section className={"panel incident-conversation" + (internal ? " internal-notes" : "")} aria-label="Ticket communication" data-view={history?"timeline":internal?"internal":"public"}>
      <div className="tabs">
        {(t.permissions.internal
          ? ["Conversation", "Internal notes", "Timeline"]
          : ["Conversation", "Timeline"]
        ).map((name) => (
          <button
            type="button"
            key={name}
            disabled={act.busy}
            className={tab === name ? "selected" : ""}
            aria-pressed={tab === name}
            onClick={() => {
              setTab(name);
              setPg(1);
              setBody("");
            }}
          >
            {name === "Timeline" ? (
              <History aria-hidden="true" />
            ) : name === "Conversation" ? (
              <MessageSquare aria-hidden="true" />
            ) : (
              <LockKeyhole aria-hidden="true" />
            )}
            {name}
          </button>
        ))}
      </div>
      <div className="pad">
        <div className="conversation-heading"><h2>{history ? "Ticket activity" : internal ? "Staff discussion" : "Public conversation"}</h2><span>{current.meta ? `${current.meta.total} ${history?"events":internal?"notes":"replies"}` : "Ticket history"}</span></div>
        {act.feedback}
        {internal && <p className="conversation-privacy"><LockKeyhole size={15} aria-hidden="true" /> Internal notes are visible to authorized support staff only.</p>}
        {current.error ? (
          <State error={current.error} retry={current.refresh} />
        ) : !current.data ? (
          <TableSkeleton rows={3} />
        ) : history ? (
          events.data?.length ? (
            events.data.map((e) => (
              <article className="entry" key={e.id}>
                <div className="entry-head">
                  <strong className="entry-identity"><span className="assignee-avatar" aria-hidden="true"><History size={14} /></span>{e.eventType}</strong>
                  <small>
                    {e.actor.name} · {time(e.createdAt)}
                  </small>
                </div>
                {e.newValue && (
                  <dl className="event-values">
                    {Object.entries(e.newValue).map(([k, v]) => (
                      <div key={k}>
                        <dt>{formatEventKey(k)}</dt>
                        <dd>
                          {k === "status" &&
                          typeof v === "string" &&
                          v in statusNames
                            ? statusNames[v as Status]
                            : String(v ?? "Unassigned")}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </article>
            ))
          ) : (
            <Empty title="No activity recorded yet" />
          )
        ) : comments.data?.length ? (
          comments.data.map((c) => (
            <article className="entry" key={c.id}>
              <div className="entry-head">
                <strong className="entry-identity"><span className="assignee-avatar" aria-hidden="true">{initials(c.author.name)}</span>{c.author.name}</strong>
                <small>{time(c.createdAt)}</small>
              </div>
              <p>{c.body}</p>
            </article>
          ))
        ) : (
          <Empty title={internal ? "No internal notes yet" : "No replies yet"}>
            {internal
              ? "Staff-only troubleshooting notes are hidden from requesters."
              : "Messages exchanged with the requester appear here."}
          </Empty>
        )}
        <Pager meta={current.meta} set={setPg} />
        {!history && t.status !== "CLOSED" && !t.archivedAt && (
          <form
            className="incident-composer"
            onSubmit={(e) => {
              e.preventDefault();
              void act.run(
                async () => {
                  await api(url + "/comments", "POST", {
                    body,
                    visibility: internal ? "INTERNAL" : "PUBLIC",
                  });
                  setBody("");
                  setPg(1);
                  comments.refresh();
                },
                internal ? "Internal note saved." : "Reply posted.",
              );
            }}
          >
            <label>
              {internal ? "Staff-only note" : "Public reply"}
              <textarea
                required
                disabled={act.busy}
                maxLength={3000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                placeholder={
                  internal
                    ? "Record internal troubleshooting context for staff…"
                    : "Write an update for the requester…"
                }
              />
            </label>
            <div className="composer-meta"><p className="reply-visibility">{internal ? "This note is not shared with the requester." : "This reply is visible to the requester and authorized support staff."}</p><span>{body.length} / 3000</span></div>
            <div className="composer-actions"><button className="primary" disabled={act.busy || !body.trim()}>{internal ? "Add note" : "Post reply"}<ArrowRight size={15} aria-hidden="true"/></button></div>
          </form>
        )}
      </div>
    </section>
  );
}

export function TicketDetail() {
  const { id } = useParams(),
    loc = useLocation(),
    r = useData<Detail>("/tickets/" + id),
    { user } = useAccount(),
    [mode, set] = useState(""),
    [next, setNext] = useState<Status>("OPEN"),
    [dirty, setDirty] = useState(false),
    act = useAction();

  const techs = useOptions<User>(
    mode === "Assign technician" ? "/users?role=TECHNICIAN&active=true" : null,
  );

  if (r.error) return <State error={r.error} retry={r.refresh} />;
  if (!r.data) return <DetailSkeleton />;

  const t = r.data,
    url = "/tickets/" + t.id;

  const returnTo =
    (loc.state as { from?: string } | null)?.from || "/app/tickets";

  const closeDialog = () => {
    set("");
    setDirty(false);
    act.clear();
  };

  const complete = () => {
    closeDialog();
    r.refresh();
  };

  const eligibleTechs =
    techs?.rows?.filter((u) => u.id !== t.requesterId) ?? [];
  const noEligibleTechs = Boolean(techs?.rows && eligibleTechs.length === 0);

  return (
    <>
      <Link className="back" to={returnTo}>
        <ArrowLeft />
        Tickets
      </Link>
      <div className="incident-reference-line"><span className="detail-ref">{t.reference}</span>{t.archivedAt && <span className="incident-archived"><Archive size={14} aria-hidden="true"/> Archived</span>}</div>
      <Header title={t.subject} />
      {t.archivedAt && <div className="incident-readonly"><Archive size={19} aria-hidden="true"/><div><strong>Archived record</strong><p>This ticket is retained for reference. Its conversation and history are read-only.</p></div></div>}
      {!t.archivedAt && t.status==="CLOSED" && <div className="incident-readonly incident-closed"><CheckCircle2 size={19} aria-hidden="true"/><div><strong>Closed ticket</strong><p>This request is closed. Its conversation remains available for reference.</p></div></div>}
      <section className="panel incident-summary" aria-label="Incident summary">
        <div><small>Status</small><StatusChip value={t.status} /></div>
        <div><small>Priority</small><PriorityChip value={t.priority} /></div>
        <div><small>Category</small><strong>{t.category.name}</strong></div>
        <div><small>Created</small><strong>{time(t.createdAt)}</strong></div>
      </section>
      <div className="detail-grid console-detail">
        <div>
          <section className="panel pad">
            <div className="incident-section-heading"><MessageSquare aria-hidden="true" /><h2>Description</h2></div>
            <p className="prose">{t.description}</p>
            {t.resolutionSummary && (
              <div className="resolution">
                <h3>Resolution</h3>
                <p>{t.resolutionSummary}</p>
              </div>
            )}
          </section>
          <Conversation t={t} />
        </div>
        <aside>
          <section className="panel pad incident-properties">
            <h2>Ticket details</h2>
            <dl className="metadata">
              {Object.entries({
                Requester: t.requester.name,
                Assignee: t.assignee?.name ?? "Unassigned",
                Impact: t.impact[0] + t.impact.slice(1).toLowerCase(),
                Urgency: t.urgency[0] + t.urgency.slice(1).toLowerCase(),
              }).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>
                    {k === "Assignee" && !t.assignee ? (
                      <span className="unassigned-pill">Unassigned</span>
                    ) : (
                      v
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="vertical-actions">
              <h3>Available actions</h3>
              {!t.permissions.edit && !t.permissions.transitions.length && !(user.role==="ADMIN" && ((!t.archivedAt && t.status!=="CLOSED") || t.status==="CLOSED")) && <p className="no-incident-actions">No actions are available for your role in this state.</p>}
              {t.permissions.edit && (
                <button type="button" onClick={() => set("Edit ticket")}>
                  <Pencil size={15} aria-hidden="true" /> Edit ticket
                </button>
              )}
              {user.role === "ADMIN" &&
                !t.archivedAt &&
                t.status !== "CLOSED" && (
                  <button
                    type="button"
                    onClick={() => set("Assign technician")}
                  >
                    <UserRound size={15} aria-hidden="true" /> Assign technician
                  </button>
                )}
              {t.permissions.transitions.map((s) => (
                <button
                  type="button"
                  key={s}
                  className={s === "RESOLVED" ? "primary" : undefined}
                  onClick={() => {
                    setNext(s);
                    set("Change status");
                  }}
                >
                  <ArrowRight size={15} aria-hidden="true" />
                  {s === "IN_PROGRESS" && t.status === "RESOLVED"
                    ? "Reopen ticket"
                    : "Move to " + statusNames[s]}
                </button>
              ))}
              {user.role === "ADMIN" && t.status === "CLOSED" && (
                <button
                  type="button"
                  className={t.archivedAt ? undefined : "archive-action"}
                  onClick={() =>
                    set(t.archivedAt ? "Restore ticket" : "Archive ticket")
                  }
                >
                  {t.archivedAt ? <ArchiveRestore size={15} aria-hidden="true" /> : <Archive size={15} aria-hidden="true" />}
                  {t.archivedAt ? "Restore ticket" : "Archive ticket"}
                </button>
              )}
            </div>
          </section>
        </aside>
      </div>
      {mode && (
        <Dialog
          title={mode}
          description={
            mode === "Assign technician"
              ? "Select an active technician who is not the requester."
              : mode === "Change status"
                ? `Update ticket status from ${statusNames[t.status]} to ${statusNames[next]}.`
                : undefined
          }
          dirty={dirty}
          close={closeDialog}
        >
          {mode === "Edit ticket" ? (
            <TicketForm
              ticket={t}
              done={complete}
              onCancel={closeDialog}
              onDirty={() => setDirty(true)}
            />
          ) : (
            <form
              onChange={() => setDirty(true)}
              onSubmit={(e) => {
                e.preventDefault();
                const fields = Object.fromEntries(
                  new FormData(e.currentTarget),
                );
                void act.run(async () => {
                  if (mode === "Assign technician") {
                    await api(url + "/assignment", "PATCH", {
                      assigneeId: fields.assigneeId || null,
                      version: t.version,
                    });
                  } else if (mode === "Change status") {
                    await api(url + "/transition", "POST", {
                      ...fields,
                      status: next,
                      version: t.version,
                    });
                  } else {
                    await api(
                      url + (t.archivedAt ? "/restore" : "/archive"),
                      "POST",
                      { version: t.version },
                    );
                  }
                  complete();
                });
              }}
            >
              {act.feedback}
              {mode === "Assign technician" ? (
                <>
                  {noEligibleTechs && (
                    <div className="warning-banner" role="status">
                      No eligible active technicians are currently available to
                      assign this ticket.
                    </div>
                  )}
                  <label>
                    Technician
                    <select
                      key={techs?.rows ? "ready" : "loading"}
                      required={t.status !== "OPEN"}
                      disabled={noEligibleTechs && t.status !== "OPEN"}
                      name="assigneeId"
                      defaultValue={t.assigneeId ?? ""}
                    >
                      {t.status === "OPEN" && (
                        <option value="">Unassigned</option>
                      )}
                      {eligibleTechs.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                    {techs?.error?.message && (
                      <small className="muted">{techs.error.message}</small>
                    )}
                  </label>
                </>
              ) : mode === "Change status" ? (
                <>
                  <p>
                    {statusNames[t.status]} → {statusNames[next]}
                  </p>
                  {(next === "PENDING" ||
                    (next === "IN_PROGRESS" && t.status === "RESOLVED") ||
                    next === "RESOLVED") && (
                    <label>
                      {next === "RESOLVED" ? "Resolution summary" : "Reason"}
                      <textarea
                        name={
                          next === "RESOLVED" ? "resolutionSummary" : "reason"
                        }
                        required
                        maxLength={3000}
                        rows={4}
                      />
                    </label>
                  )}
                </>
              ) : (
                <p>
                  {t.archivedAt
                    ? "Restore this ticket to the closed-ticket list?"
                    : "Archive this closed ticket? Its history will be retained."}
                </p>
              )}
              <div className="dialog-actions">
                <button type="button" onClick={closeDialog} disabled={act.busy}>
                  Cancel
                </button>
                <button
                  className="primary"
                  disabled={
                    act.busy ||
                    (mode === "Assign technician" &&
                      (!techs?.rows ||
                        (noEligibleTechs && t.status !== "OPEN")))
                  }
                >
                  Confirm
                </button>
              </div>
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}
