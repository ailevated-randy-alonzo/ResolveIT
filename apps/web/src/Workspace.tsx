import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Routes, Route, Link, NavLink, Navigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Ticket,
  Plus,
  BookOpen,
  Bell,
  Settings as Cog,
  Users,
  Tags,
  ClipboardList,
  Inbox,
  Menu,
  X,
  LogOut,
  ChevronRight,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  BriefcaseBusiness,
} from "lucide-react";
import { userRoles } from "../../../packages/shared/src/workflow";
import { Brand, DashboardSkeleton, Empty, api, initials, useAction, type User } from "./lib";
import WorkspaceNavigator from "./WorkspaceNavigator";
import { TicketList, TicketDetail, NewTicket } from "./TicketPages";
import { Knowledge, ArticleEditor, ArticlePage } from "./Knowledge";
import { Admin, Notifications, Settings } from "./Manage";
import { ThemeToggle } from "./theme";
import "./styles/workspace.css";

const Dashboard = lazy(() => import("./Dashboard"));

function NotFound() {
  return (
    <Empty title="Page not found">
      <Link to="/app/dashboard">Return to overview</Link>
    </Empty>
  );
}

export default function Workspace({
  user,
  logout,
}: {
  user: User;
  logout: () => Promise<void>;
}) {
  const loc = useLocation(),
    drawer = useRef<HTMLDialogElement>(null),
    menuTrigger = useRef<HTMLButtonElement>(null),
    accountMenuRef = useRef<HTMLDivElement>(null),
    accountTrigger = useRef<HTMLButtonElement>(null),
    act = useAction(),
    role = user.role;

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("resolveit.sidebar") === "1";
    } catch {
      return false;
    }
  });
  const [accountOpen, setAccountOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("resolveit.sidebar", next ? "1" : "0");
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  useEffect(() => {
    let active = true;
    const loadUnread = () => {
      api<unknown[]>("/notifications?page=1&pageSize=1")
        .then((res) => {
          if (active) setUnread(res.unread ?? 0);
        })
        .catch(() => {
          // non-blocking badge fetch
        });
    };
    loadUnread();
    window.addEventListener("notifications-changed", loadUnread);
    return () => {
      active = false;
      window.removeEventListener("notifications-changed", loadUnread);
    };
  }, [user.id]);

  useEffect(() => {
    drawer.current?.close();
    setAccountOpen(false);
    window.scrollTo(0, 0);
  }, [loc.pathname, loc.search]);

  useEffect(() => {
    if (!accountOpen) return;
    const onPointer = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccountOpen(false);
        accountTrigger.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountOpen]);

  const ticketsLabel =
    role === "ADMIN"
      ? "All tickets"
      : role === "TECHNICIAN"
        ? "My work"
        : "My tickets";

  const main = [
    { to: "/app/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/app/tickets", label: ticketsLabel, icon: Ticket },
    ...(role === "TECHNICIAN"
      ? [
          {
            to: "/app/tickets?scope=queue",
            label: "Unassigned queue",
            icon: Inbox,
          },
          {
            to: "/app/tickets?scope=mine",
            label: "My requests",
            icon: BriefcaseBusiness,
          },
        ]
      : []),
    ...(role === "REQUESTER"
      ? [{ to: "/app/tickets/new", label: "New ticket", icon: Plus }]
      : []),
    { to: "/app/knowledge", label: "Knowledge base", icon: BookOpen },
  ];
  const admin = [
    { to: "/app/admin/users", label: "Users", icon: Users },
    { to: "/app/admin/categories", label: "Categories", icon: Tags },
    { to: "/app/admin/audit", label: "Audit log", icon: ClipboardList },
  ];
  const account = [
    { to: "/app/notifications", label: "Notifications", icon: Bell },
    { to: "/app/settings", label: "Settings", icon: Cog },
  ];

  const isNavActive = (to: string) => {
    const [path, search] = to.split("?");
    if (search) {
      return path === loc.pathname && loc.search.includes(search);
    }
    if (path === "/app/tickets") {
      if (
        loc.pathname === "/app/tickets" &&
        (loc.search.includes("scope=queue") ||
          loc.search.includes("scope=mine"))
      ) {
        return false;
      }
      if (role === "REQUESTER" && loc.pathname === "/app/tickets/new") {
        return false;
      }
      return (
        loc.pathname === "/app/tickets" ||
        loc.pathname.startsWith("/app/tickets/")
      );
    }
    if (path === "/app/knowledge") {
      return (
        loc.pathname === "/app/knowledge" ||
        loc.pathname.startsWith("/app/knowledge/")
      );
    }
    return path === loc.pathname;
  };

  const links = (label: string, items: typeof main) => (
    <div className="nav-group">
      <small>{label}</small>
      {items.map(({ to, label: itemLabel, icon: I }) => {
        const active = isNavActive(to);
        const showBadge = to === "/app/notifications" && unread > 0;
        return (
          <Link
            key={to}
            className={active ? "nav-active" : ""}
            aria-current={active ? "page" : undefined}
            aria-label={showBadge ? `${itemLabel} (${unread} unread)` : itemLabel}
            title={collapsed ? itemLabel : undefined}
            to={to}
          >
            <I aria-hidden="true" />
            <span className="nav-label">{itemLabel}</span>
            {showBadge && (
              <span className="nav-badge" aria-label={unread + " unread"}>
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );

  const side = (
    <>
      <div className="brand-row">
        <Link to="/app/dashboard" className="workspace-brand-link" aria-label="ResolveIT service overview"><Brand /></Link>
      </div>
      <div className="workspace-role-context"><span className="workspace-role-icon"><BriefcaseBusiness size={17} aria-hidden="true"/></span><div><strong>{userRoles[role]}</strong><small>Service desk workspace</small></div></div>
      <nav aria-label="Workspace navigation">
        {links("Workspace", main)}
        {role === "ADMIN" && links("Administration", admin)}
        {links("Account", account)}
      </nav>
      <div className="side-user">
        <span className="avatar" aria-hidden="true">
          {initials(user.name)}
        </span>
        <div className="side-user-meta">
          <b>{user.name}</b>
          <small>{userRoles[role]}</small>
        </div>
        <button
          type="button"
          aria-label="Sign out"
          title="Sign out"
          disabled={act.busy}
          onClick={() => void act.run(logout)}
        >
          <LogOut />
        </button>
      </div>
      {act.feedback}
    </>
  );

  const crumbs = (() => {
    const p = loc.pathname;
    if (p.startsWith("/app/admin/")) {
      const sub =
        p.endsWith("/users")
          ? "Users"
          : p.endsWith("/categories")
            ? "Categories"
            : "Audit log";
      return [
        { label: "Administration", to: "/app/admin/users" },
        { label: sub },
      ];
    }
    if (p === "/app/notifications" || p === "/app/settings") {
      return [
        { label: "Account", to: "/app/settings" },
        { label: p === "/app/notifications" ? "Notifications" : "Settings" },
      ];
    }
    if (p === "/app/tickets/new") {
      return [
        { label: "Workspace", to: "/app/dashboard" },
        { label: ticketsLabel, to: "/app/tickets" },
        { label: "New ticket" },
      ];
    }
    if (p.startsWith("/app/tickets/")) {
      return [
        { label: "Workspace", to: "/app/dashboard" },
        { label: ticketsLabel, to: "/app/tickets" },
        { label: "Ticket details" },
      ];
    }
    if (p === "/app/knowledge/new") {
      return [
        { label: "Workspace", to: "/app/dashboard" },
        { label: "Knowledge base", to: "/app/knowledge" },
        { label: "New article" },
      ];
    }
    if (p.startsWith("/app/knowledge/") && p.endsWith("/edit")) {
      return [
        { label: "Workspace", to: "/app/dashboard" },
        { label: "Knowledge base", to: "/app/knowledge" },
        { label: "Edit draft" },
      ];
    }
    if (p.startsWith("/app/knowledge/")) {
      return [
        { label: "Workspace", to: "/app/dashboard" },
        { label: "Knowledge base", to: "/app/knowledge" },
        { label: "Article" },
      ];
    }
    const matched =
      [...main, ...admin, ...account].find(
        (x) => x.to === loc.pathname + loc.search,
      ) || [...main, ...admin, ...account].find((x) => x.to === loc.pathname);
    return [
      { label: "Workspace", to: "/app/dashboard" },
      { label: matched?.label ?? "Overview" },
    ];
  })();

  return (
    <div className={"shell operations-workspace" + (collapsed ? " sidebar-collapsed" : "")}>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <aside className="sidebar">{side}</aside>
      <dialog
        className="drawer"
        ref={drawer}
        aria-label="Workspace menu"
        onClose={() => menuTrigger.current?.focus()}
      >
        <button
          type="button"
          className="drawer-close"
          onClick={() => drawer.current?.close()}
          aria-label="Close menu"
        >
          <X />
        </button>
        {side}
      </dialog>
      <div className="workspace">
        <header className="topbar">
          <button
            ref={menuTrigger}
            type="button"
            className="menu-button"
            onClick={() => drawer.current?.showModal()}
            aria-label="Open menu"
            aria-haspopup="dialog"
          >
            <Menu />
          </button>
          <button
            type="button"
            className="topbar-collapse"
            onClick={toggleSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
          <nav className="crumb" aria-label="Breadcrumb">
            {crumbs.map((c, idx) => (
              <span
                key={c.label + idx}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                {idx > 0 && (
                  <ChevronRight
                    className={idx === 1 ? "crumb-sep-root" : undefined}
                    aria-hidden="true"
                  />
                )}
                {c.to && idx < crumbs.length - 1 ? (
                  <Link
                    to={c.to}
                    className={idx === 0 ? "crumb-root" : undefined}
                  >
                    {c.label}
                  </Link>
                ) : (
                  <span className="crumb-current" aria-current="page">
                    {c.label}
                  </span>
                )}
              </span>
            ))}
          </nav>
          <div className="topbar-actions">
            <WorkspaceNavigator items={[
              ...main.map((item) => ({ ...item, group: "Workspace" })),
              ...(role === "ADMIN" ? admin.map((item) => ({ ...item, group: "Administration" })) : []),
              ...account.map((item) => ({ ...item, group: "Account" })),
            ]} />
            <ThemeToggle />
            <NavLink
              className="top-notice"
              to="/app/notifications"
              aria-label={
                unread > 0
                  ? `View notifications (${unread} unread)`
                  : "View notifications"
              }
            >
              <Bell />
              {unread > 0 && (
                <span className="notice-dot" aria-hidden="true">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </NavLink>
            <div className="account-menu" ref={accountMenuRef}>
              <button
                type="button"
                className="profile-trigger"
                ref={accountTrigger}
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((o) => !o)}
              >
                <span className="profile-trigger-avatar" aria-hidden="true">
                  {initials(user.name)}
                </span>
                <span className="profile-trigger-name">
                  {user.name.split(" ")[0]}
                </span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {accountOpen && (
                <div className="account-dropdown" role="menu">
                  <div className="account-dropdown-head">
                    <strong>{user.name}</strong>
                    <small>{user.email}</small>
                    <span className={"chip account-dropdown-role " + role}>
                      {userRoles[role]}
                    </span>
                  </div>
                  <Link
                    role="menuitem"
                    to="/app/settings"
                    onClick={() => setAccountOpen(false)}
                  >
                    <Cog size={16} aria-hidden="true" />
                    Account settings
                  </Link>
                  <Link
                    role="menuitem"
                    to="/app/notifications"
                    onClick={() => setAccountOpen(false)}
                  >
                    <Bell size={16} aria-hidden="true" />
                    Notifications
                    {unread > 0 && <span className="nav-badge">{unread}</span>}
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    className="dropdown-signout"
                    disabled={act.busy}
                    onClick={() => {
                      setAccountOpen(false);
                      void act.run(logout);
                    }}
                  >
                    <LogOut size={16} aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="content" tabIndex={-1}>
          <Routes>
            <Route
              path="dashboard"
              element={
                <Suspense fallback={<DashboardSkeleton />}>
                  <Dashboard />
                </Suspense>
              }
            />
            <Route path="tickets" element={<TicketList />} />
            <Route path="tickets/new" element={<NewTicket />} />
            <Route
              path="tickets/:id"
              element={<TicketDetail key={loc.pathname} />}
            />
            <Route path="knowledge" element={<Knowledge />} />
            <Route path="knowledge/new" element={<ArticleEditor />} />
            <Route path="knowledge/:id/edit" element={<ArticleEditor />} />
            <Route path="knowledge/:id" element={<ArticlePage />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="settings" element={<Settings />} />
            {(["users", "categories", "audit"] as const).map((s) => (
              <Route
                key={s}
                path={"admin/" + s}
                element={<Admin key={s} section={s} />}
              />
            ))}
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

