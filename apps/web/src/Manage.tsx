import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Bell, ShieldCheck, X, Users, Tags, ClipboardList, CheckCircle2, UserRound, LockKeyhole } from "lucide-react";
import {
  roles,
  userRoles,
  name,
  password,
} from "../../../packages/shared/src/domain";
import {
  api,
  Header,
  State,
  Empty,
  Pager,
  TableSkeleton,
  initials,
  notifyNotificationsChanged,
  query,
  useAccount,
  useAction,
  useData,
  useDebouncedValue,
  setToken,
  time,
  type User,
  type Category,
} from "./lib";
import { Dialog } from "./TicketPages";
import { Password } from "./Auth";

type Log = {
  id: string;
  actor: { name: string };
  action: string;
  targetType: string;
  targetId: string;
  targetLabel: string | null;
  createdAt: string;
  metadata: Record<string, unknown> | null;
};

export function Admin({
  section,
}: {
  section: "users" | "categories" | "audit";
}) {
  const [pg, setPg] = useState(1),
    [q, setQ] = useState(""),
    [target, setTarget] = useState<User | Category | "new" | null>(null),
    [dirty, setDirty] = useState(false),
    [role, setRole] = useState(""),
    [active, setActive] = useState(""),
    [targetType, setTargetType] = useState("");
  const debouncedQ = useDebouncedValue(q, 200);
  const { user } = useAccount(),
    act = useAction();

  const url =
    section === "audit"
      ? "/audit-logs"
      : section === "users"
        ? "/users"
        : "/categories";

  const r = useData<(User | Category | Log)[]>(
    user.role === "ADMIN"
      ? url +
          "?" +
          query({
            q: debouncedQ,
            page: pg,
            role: section === "users" ? role : undefined,
            active:
              section === "users" || section === "categories"
                ? active || undefined
                : undefined,
            inactive: section === "categories" ? "true" : undefined,
            targetType: section === "audit" ? targetType || undefined : undefined,
          })
      : null,
  );

  if (user.role !== "ADMIN")
    return (
      <Empty title="Administrator access required">
        <Link to="/app/dashboard">Return home</Link>
      </Empty>
    );

  const title = {
      users: "User directory",
      categories: "Ticket categories",
      audit: "Audit log",
    }[section],
    editing = target && target !== "new" ? target : null;

  const closeDialog = () => {
    setTarget(null);
    setDirty(false);
    act.clear();
  };

  return (
    <>
      <Header
        title={title}
        sub={
          {
            users: "Manage user roles and service desk account access.",
            categories:
              "Organize support requests and knowledge base articles.",
            audit: "Review recorded administrative changes across the system.",
          }[section]
        }
        action={
          section === "categories" && (
            <button
              type="button"
              className="primary"
              onClick={() => setTarget("new")}
            >
              <Plus />
              New category
            </button>
          )
        }
      />
      <section className="panel management-console" aria-label={title} data-section={section}>
        <div className="management-heading">{section==="users"?<Users aria-hidden="true"/>:section==="categories"?<Tags aria-hidden="true"/>:<ClipboardList aria-hidden="true"/>}<div><strong>{section==="users"?"Workspace access":section==="categories"?"Service classification":"Administrative history"}</strong><span>{section==="users"?"Review roles and account availability.":section==="categories"?"Manage the categories used in requests and guides.":"Review recorded actions and expand details when needed."}</span></div></div>
        <div className="filters" role="group" aria-label="Filter records">
          <label className="search">
            <Search aria-hidden="true" />
            <input
              aria-label={"Search " + section}
              placeholder={
                section === "audit" ? "Search actions or actors" : "Search " + section
              }
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPg(1);
              }}
            />
            {q && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => {
                  setQ("");
                  setPg(1);
                }}
              >
                <X size={15} />
              </button>
            )}
          </label>
          {section === "users" && (
            <select
              aria-label="Filter role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPg(1);
              }}
            >
              <option value="">All roles</option>
              {roles.map((v) => (
                <option value={v} key={v}>
                  {userRoles[v]}
                </option>
              ))}
            </select>
          )}
          {(section === "users" || section === "categories") && (
            <select
              aria-label={
                section === "users"
                  ? "Filter account status"
                  : "Filter category status"
              }
              value={active}
              onChange={(e) => {
                setActive(e.target.value);
                setPg(1);
              }}
            >
              <option value="">
                {section === "users"
                  ? "All account statuses"
                  : "All category statuses"}
              </option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          )}
          {section === "audit" && (
            <select
              aria-label="Filter record type"
              value={targetType}
              onChange={(e) => {
                setTargetType(e.target.value);
                setPg(1);
              }}
            >
              <option value="">All record types</option>
              <option value="Ticket">Tickets</option>
              <option value="User">Users</option>
              <option value="Category">Categories</option>
              <option value="Article">Knowledge articles</option>
            </select>
          )}
          {(q ||
            (section === "users" && role) ||
            (section !== "audit" && active) ||
            (section === "audit" && targetType)) && (
            <button
              type="button"
              className="btn-sm"
              onClick={() => {
                setQ("");
                setRole("");
                setActive("");
                setTargetType("");
                setPg(1);
              }}
            >
              Clear filters
            </button>
          )}
        </div>
        <div className="list-caption">
          <span role="status">{r.meta ? <><strong>{r.meta.total} {r.meta.total===1?"record":"records"}</strong>{r.meta.total>0 && <span> · Showing {(r.meta.page-1)*r.meta.pageSize+1}–{Math.min(r.meta.page*r.meta.pageSize,r.meta.total)}</span>}</> : r.error?"Unable to load records":"Loading records…"}</span>
        </div>
        {r.error ? (
          <State error={r.error} retry={r.refresh} />
        ) : !r.data ? (
          <TableSkeleton rows={5} />
        ) : !r.data.length ? (
          <Empty
            title={
              section === "audit"
                ? q || targetType
                  ? "No matching audit events"
                  : "No audit events recorded yet"
                : "No records found"
            }
          >
            {section === "audit"
              ? q || targetType
                ? "Try another search or clear your filters."
                : "Administrative actions such as category updates and user access changes appear here automatically."
              : "Try adjusting your search or filter criteria."}
          </Empty>
        ) : (
          <div className={"tablewrap admin-table admin-table-" + section}>
            <table aria-label={section === "audit" ? "Audit events" : section === "users" ? "User directory" : "Ticket categories"}>
              <thead>
                <tr>
                  {(section === "audit"
                    ? ["Event", "Actor", "Record", "Date and time"]
                    : section === "users"
                      ? ["Name", "Role", "Account", "Action"]
                      : ["Category", "Description", "Availability", "Action"]
                  ).map((s) => (
                    <th scope="col" key={s}>{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.data.map((row) =>
                  "actor" in row ? (
                    <tr key={row.id}>
                      <td>
                        <strong>
                          {row.targetType === "Ticket" && row.action === "archive"
                            ? "Ticket archived"
                            : row.targetType === "Ticket" && row.action === "restore"
                              ? "Ticket restored"
                              : row.action}
                        </strong>
                      </td>
                      <td><span className="table-assignee"><span className="assignee-avatar" aria-hidden="true">{initials(row.actor.name)}</span><span>{row.actor.name}</span></span></td>
                      <td>
                        <div className="audit-record">
                          <strong className={row.targetType === "Ticket" && row.targetLabel ? "audit-ticket-reference" : undefined}>
                            {row.targetLabel ?? "Record unavailable"}
                          </strong>
                          <small className="audit-type">{row.targetType}</small>
                          <details>
                            <summary>Record ID</summary>
                            <small style={{ overflowWrap: "anywhere" }}>
                              {row.targetId}
                            </small>
                          </details>
                        </div>
                        {row.metadata && (
                          <details style={{ marginTop: 6 }}>
                            <summary>Details</summary>
                            <pre>{JSON.stringify(row.metadata, null, 2)}</pre>
                          </details>
                        )}
                      </td>
                      <td>{time(row.createdAt)}</td>
                    </tr>
                  ) : "email" in row ? (
                    <tr key={row.id}>
                      <td>
                        <div className="identity-cell">
                          <span className="avatar avatar-sm" aria-hidden="true">
                            {initials(row.name)}
                          </span>
                          <div>
                            <b>{row.name}</b>
                            <small>{row.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={"chip " + row.role}>
                          {userRoles[row.role]}
                        </span>
                      </td>
                      <td>
                        <span
                          className={
                            "chip " + (row.isActive ? "RESOLVED" : "CLOSED")
                          }
                        >
                          <i aria-hidden="true" />
                          {row.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        {row.id !== user.id ? (
                          <button
                            type="button"
                            className="btn-sm"
                            onClick={() => setTarget(row)}
                          >
                            Edit
                          </button>
                        ) : (
                          <small>Your account</small>
                        )}
                      </td>
                    </tr>
                  ) : (
                    <tr key={row.id}>
                      <td>{row.name}</td>
                      <td>
                        {row.description ? (
                          row.description
                        ) : (
                          <span className="muted">No description provided</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={
                            "chip " + (row.isActive ? "RESOLVED" : "CLOSED")
                          }
                        >
                          <i aria-hidden="true" />
                          {row.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-sm"
                          onClick={() => setTarget(row)}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        )}
        <Pager meta={r.meta} set={setPg} />
      </section>
      {target && (
        <Dialog
          title={
            section === "users"
              ? "Edit user access"
              : editing
                ? "Edit category"
                : "New category"
          }
          description={
            section === "users"
              ? "Changing role or deactivating an account takes effect immediately."
              : editing
                ? "Update the category details or toggle its availability for new tickets."
                : "Create a category to classify incoming support tickets and guides."
          }
          dirty={dirty}
          close={closeDialog}
        >
          {act.feedback}
          <form
            onChange={() => setDirty(true)}
            onSubmit={(e) => {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              void act.run(
                async () => {
                  const body =
                    section === "users"
                      ? { role: data.role, isActive: data.active === "true" }
                      : {
                          name: data.name,
                          description: data.description,
                          ...(editing
                            ? { isActive: data.active === "true" }
                            : {}),
                        };
                  await api(
                    url + (editing ? "/" + editing.id : ""),
                    editing ? "PATCH" : "POST",
                    body,
                  );
                  closeDialog();
                  r.refresh();
                },
                section === "users"
                  ? "User access updated."
                  : editing
                    ? "Category updated."
                    : "Category created.",
              );
            }}
          >
            {section === "users" && editing && "role" in editing ? (
              <>
                <div className="identity-cell">
                  <span className="avatar avatar-sm" aria-hidden="true">
                    {initials(editing.name)}
                  </span>
                  <div>
                    <b>{editing.name}</b>
                    <small>{editing.email}</small>
                  </div>
                </div>
                <label>
                  Role
                  <select name="role" defaultValue={editing.role}>
                    {roles.map((v) => (
                      <option key={v} value={v}>
                        {userRoles[v]}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                <label>
                  Category name
                  <input
                    name="name"
                    defaultValue={editing?.name}
                    required
                    minLength={2}
                    maxLength={80}
                    placeholder="e.g., Network & VPN"
                  />
                </label>
                <label>
                  Description
                  <textarea
                    name="description"
                    rows={3}
                    maxLength={500}
                    placeholder="Briefly explain which tickets belong in this category"
                    defaultValue={
                      editing && "description" in editing
                        ? (editing.description ?? "")
                        : ""
                    }
                  />
                </label>
              </>
            )}
            {editing && (
              <label>
                Account or category state
                <select name="active" defaultValue={String(editing.isActive)}>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
                {section === "users" && (
                  <span className="field-hint">
                    Deactivating an account immediately revokes all active
                    sessions for this user.
                  </span>
                )}
              </label>
            )}
            <div className="dialog-actions">
              <button type="button" onClick={closeDialog} disabled={act.busy}>
                Cancel
              </button>
              <button className="primary" disabled={act.busy}>
                Confirm changes
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}

type Notice = {
  id: string;
  message: string;
  readAt: string | null;
  createdAt: string;
  ticketId: string;
};

export function Notifications() {
  const [pg, setPg] = useState(1),
    r = useData<Notice[]>("/notifications?page=" + pg),
    act = useAction();

  return (
    <>
      <Header
        title="Notifications"
        sub={r.error ? "Unable to load notification count." : r.loading ? "Checking for updates…" : (r.unread ?? 0) + " unread updates"}
        action={
          <button
            type="button"
            disabled={act.busy || !r.unread}
            onClick={() =>
              void act.run(async () => {
                await api("/notifications/read-all", "POST");
                r.refresh();
                notifyNotificationsChanged();
              }, "All notifications marked as read.")
            }
          >
            Mark all read
          </button>
        }
      />
      {act.feedback}
      <section className="panel notification-center" aria-label="Notification inbox">
        <div className="management-heading"><Bell aria-hidden="true"/><div><strong>Activity inbox</strong><span>Ticket assignments, replies and status updates.</span></div></div>
        {r.error ? (
          <State error={r.error} retry={r.refresh} />
        ) : !r.data ? (
          <TableSkeleton rows={4} />
        ) : r.data.length ? (
          r.data.map((n) => (
            <article
              key={n.id}
              className={"notice" + (n.readAt ? "" : " unread")}
            >
              <span
                className={"icon-tile " + (n.readAt ? "neutral" : "blue")}
                aria-hidden="true"
              >
                <Bell />
              </span>
              <div>
                <Link to={"/app/tickets/" + n.ticketId}>{n.message}</Link>
                <small>
                  {time(n.createdAt)} · {n.readAt ? "Read" : "Unread"}
                </small>
              </div>
              {!n.readAt && (
                <button
                  type="button"
                  className="btn-sm"
                  disabled={act.busy}
                  onClick={() =>
                    void act.run(async () => {
                      await api("/notifications/" + n.id + "/read", "PATCH");
                      r.refresh();
                      notifyNotificationsChanged();
                    })
                  }
                >
                  Mark read
                </button>
              )}
            </article>
          ))
        ) : (
          <div className="notification-empty"><span className="notification-empty-icon"><CheckCircle2 size={28} aria-hidden="true"/></span><h2>You’re all caught up</h2><p>Updates on ticket assignments, replies, and status changes appear here.</p><Link className="button" to="/app/tickets">Browse tickets</Link></div>
        )}
        <Pager meta={r.meta} set={setPg} />
      </section>
    </>
  );
}

export function Settings() {
  const { user, update } = useAccount(),
    profile = useAction(),
    pw = useAction(),
    [newPw, setNewPw] = useState("");

  const pwBytes = new TextEncoder().encode(newPw).length;
  const pwValid = pwBytes >= 12 && pwBytes <= 72;

  return (
    <>
      <Header
        title="Account settings"
        sub="Manage your profile details and sign-in credentials."
      />
      <section className="panel account-banner">
        <span className="avatar avatar-lg" aria-hidden="true">
          {initials(user.name)}
        </span>
        <div>
          <h2>{user.name}</h2>
          <div className="account-banner-meta">
            <small>{user.email}</small>
            <span className={"chip " + user.role}>
              <ShieldCheck size={13} aria-hidden="true" />
              {userRoles[user.role]}
            </span>
          </div>
        </div>
      </section>
      <div className="settings-grid">
        <section className="panel form-panel">
          <h2 className="settings-section-title"><UserRound size={19} aria-hidden="true"/> Profile</h2>
          <p className="settings-intro">Update the name shown in your workspace and support conversations.</p>
          {profile.feedback}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const n = new FormData(e.currentTarget).get("name");
              void profile.run(
                async () =>
                  update(
                    (
                      await api<User>("/auth/profile", "PATCH", {
                        name: name.parse(n),
                      })
                    ).data,
                  ),
                "Profile updated.",
              );
            }}
          >
            <label>
              Full name
              <input
                name="name"
                defaultValue={user.name}
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <label>
              Email address
              <input value={user.email} readOnly aria-readonly="true" />
              <span className="field-hint">
                Read-only. Contact a service desk administrator to change your
                email address.
              </span>
            </label>
            <p className="role-label">
              <ShieldCheck aria-hidden="true" />
              Role: {userRoles[user.role]} (read-only)
            </p>
            <button className="primary" disabled={profile.busy}>
              Save profile
            </button>
          </form>
        </section>
        <section className="panel form-panel">
          <h2 className="settings-section-title"><LockKeyhole size={19} aria-hidden="true"/> Change password</h2>
          <p className="settings-intro">Choose a strong, unique password to protect your account.</p>
          {pw.feedback}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget,
                fields = Object.fromEntries(new FormData(f));
              void pw.run(async () => {
                password.parse(fields.newPassword);
                setToken(
                  (
                    await api<{ csrf: string }>(
                      "/auth/change-password",
                      "POST",
                      fields,
                    )
                  ).data.csrf,
                );
                f.reset();
                setNewPw("");
              }, "Password changed. Other sessions have been revoked.");
            }}
          >
            <Password label="Current password" name="currentPassword" />
            <Password
              label="New password"
              name="newPassword"
              auto="new-password"
              value={newPw}
              onChange={setNewPw}
            />
            <div
              className={
                "pw-meter" +
                (newPw.length === 0 ? "" : pwValid ? " valid" : " invalid")
              }
            >
              <span>Use a long password (12–72 UTF-8 bytes). Spaces are allowed.</span>
              {newPw.length > 0 && <span>{pwBytes} / 72 bytes</span>}
            </div>
            <button className="primary" disabled={pw.busy}>
              Update password
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
