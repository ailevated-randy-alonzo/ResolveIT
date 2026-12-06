import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  CheckCheck,
  Clock3,
  Layers3,
  Plus,
  Ticket,
  Inbox,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  priorityNames,
  statusNames,
  statuses,
  priorities,
  type Status,
  type Priority,
} from "../../../packages/shared/src/domain";
import {
  DashboardSkeleton,
  Header,
  State,
  TicketTable,
  useAccount,
  useData,
  type Row,
} from "./lib";

type Metrics = {
  status: Record<Status, number>;
  priority: Record<Priority, number>;
  recent: Row[];
  activity: { day: string; count: number }[];
  unassigned?: number;
};

function formatUtcDay(isoDay: string) {
  const [year, month, dayNum] = isoDay.split("-").map(Number);
  if (!year || !month || !dayNum) return isoDay.slice(5);
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, dayNum)));
}

export default function Dashboard() {
  const { user } = useAccount(),
    result = useData<Metrics>("/dashboard"),
    d = result.data;

  const header = (
    <Header
      title="Service overview"
      sub={
        "Welcome back, " +
        user.name.split(" ")[0] +
        ". Here’s your service desk at a glance."
      }
      action={
        <Link
          className="primary button"
          to={
            user.role === "TECHNICIAN"
              ? "/app/tickets?scope=queue"
              : user.role === "ADMIN"
                ? "/app/tickets"
                : "/app/tickets/new"
          }
        >
          {user.role === "TECHNICIAN" ? (
            <Inbox />
          ) : user.role === "ADMIN" ? (
            <Ticket />
          ) : (
            <Plus />
          )}
          {user.role === "TECHNICIAN"
            ? "My queue"
            : user.role === "ADMIN"
              ? "Manage tickets"
              : "New ticket"}
        </Link>
      }
    />
  );

  if (result.error) {
    return (
      <>
        {header}
        <State error={result.error} retry={result.refresh} />
      </>
    );
  }
  if (!d) {
    return (
      <>
        {header}
        <DashboardSkeleton />
      </>
    );
  }

  const total = Object.values(d.status).reduce((a, b) => a + b, 0);
  const stats = [
    {
      name: "Total tickets",
      value: total,
      icon: Layers3,
      color: "blue",
      to: "/app/tickets",
    },
    {
      name: "Open work",
      value: d.status.OPEN + d.status.IN_PROGRESS,
      icon: Ticket,
      color: "blue",
      to: "/app/tickets?status=OPEN_WORK",
    },
    {
      name: "Pending",
      value: d.status.PENDING,
      icon: Clock3,
      color: "amber",
      to: "/app/tickets?status=PENDING",
    },
    {
      name: "Resolved or closed",
      value: d.status.RESOLVED + d.status.CLOSED,
      icon: CheckCheck,
      color: "green",
      to: "/app/tickets?status=COMPLETED",
    },
  ];
  const scope =
    user.role === "ADMIN"
      ? "All active records"
      : user.role === "TECHNICIAN"
        ? "Assigned to you"
        : "Your requests";

  const activityTotal = d.activity.reduce((sum, item) => sum + item.count, 0);
  const completed = d.status.RESOLVED + d.status.CLOSED;
  const completedShare = total ? Math.round((completed / total) * 100) : 0;

  return (
    <>
      {header}
      <div className="operations-metrics-heading"><div><span className="operations-eyebrow">SERVICE OPERATIONS</span><h2>Workspace metrics</h2></div><span className="operations-scope"><Layers3 size={15} aria-hidden="true"/>{scope}</span></div>
      <div className="stats console-stats">
        {stats.map(({ icon: I, ...s }) => (
          <Link className="stat" key={s.name} to={s.to} data-metric={s.name === "Total tickets" ? "total" : s.name === "Open work" ? "open" : s.name === "Pending" ? "pending" : "completed"}>
            <div className="console-stat-title">
              <span>{s.name}</span>
              <span className={"icon-tile " + s.color} aria-hidden="true"><I /></span>
            </div>
            <div className="console-stat-value">
              <strong>{s.value}</strong>
              <small>{s.name === "Total tickets" ? scope : total ? `${Math.round(s.value / total * 100)}% of active records` : "No records"}</small>
            </div>
            <span className="console-stat-meter" aria-hidden="true"><span className={s.color} style={{ width: `${total ? s.value / total * 100 : 0}%` }} /></span>
            <ArrowRight className="stat-arrow" aria-hidden="true" />
          </Link>
        ))}
      </div>
      {user.role === "TECHNICIAN" && (
        <Link className="queue-link" to="/app/tickets?scope=queue">
          <Inbox aria-hidden="true" />
          {d.unassigned} open tickets available to claim{" "}
          <ArrowRight aria-hidden="true" />
        </Link>
      )}
      <div className="operations-analysis-heading"><h2>Service activity &amp; distribution</h2><span>Explore a status or priority to filter your tickets.</span></div>
      <div className="charts console-charts">
        <section className="panel console-activity">
          <div className="panel-head">
            <div>
              <h2>Ticket activity</h2>
              <small>Tickets created per day</small>
            </div>
            <span className="period-pill">
              <Activity size={13} aria-hidden="true" />
              Last 7 days (UTC)
            </span>
          </div>
          <div className="activity-context"><strong>{activityTotal}</strong><span>Requests created in this period</span></div>
          <div className="chart" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={d.activity}
                margin={{ left: 0, right: 12, top: 12, bottom: 4 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--chart-grid)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="day"
                  tickFormatter={formatUtcDay}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--secondary)", fontSize: 12 }}
                />
                <YAxis
                  width={40}
                  domain={[0, (dataMax: number) => Math.max(1, dataMax)]}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--secondary)", fontSize: 12 }}
                />
                <Tooltip
                  isAnimationActive={false}
                  labelFormatter={(label) => formatUtcDay(String(label)) + " (UTC)"}
                  labelStyle={{ color: "var(--text-primary)" }}
                  itemStyle={{ color: "var(--text-primary)" }}
                  contentStyle={{
                    borderRadius: 4,
                    border: "1px solid var(--line-strong)",
                    backgroundColor: "var(--surface)",
                    color: "var(--text-primary)",
                    fontSize: 12.5,
                    boxShadow: "var(--shadow-md)",
                  }}
                />
                <Area
                  dataKey="count"
                  name="Tickets created"
                  type="linear"
                  stroke="var(--chart-line)"
                  strokeWidth={2.6}
                  fill="var(--chart-fill)"
                  fillOpacity={0.13}
                  isAnimationActive={false}
                  dot={{ r: 3, fill: "var(--chart-dot)", strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: "var(--chart-line)" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {activityTotal === 0 && (
            <p className="chart-empty">
              No tickets were created during this period.
            </p>
          )}
          <details className="chart-data">
            <summary>View daily counts (accessible summary)</summary>
            <div className="operations-daily-table"><table aria-label="Daily ticket counts in UTC"><thead><tr><th scope="col">Date (UTC)</th><th scope="col">Tickets created</th></tr></thead><tbody>{d.activity.map(x=><tr key={x.day}><th scope="row">{formatUtcDay(x.day)}</th><td>{x.count}</td></tr>)}</tbody></table></div>
          </details>
        </section>
        <section className="panel console-status">
          <div className="panel-head">
            <div>
              <h2>Status breakdown</h2>
              <small>Click a status to filter tickets</small>
            </div>
          </div>
          <div className="bars">
            {statuses.map((s) => (
              <Link
                className={"bar " + s}
                key={s}
                to={"/app/tickets?status=" + s}
              >
                <div>
                  <span>{statusNames[s]}</span>
                  <b>{d.status[s]}</b>
                </div>
                <progress
                  aria-label={statusNames[s]}
                  max={total || 1}
                  value={d.status[s]}
                />
              </Link>
            ))}
          </div>
        </section>
        <section className="panel console-priorities">
          <div className="panel-head">
            <div>
              <h2>Priority breakdown</h2>
              <small>All time · {scope}</small>
            </div>
          </div>
          <div className="priority-grid">
            {priorities.map((p) => (
              <Link
                key={p}
                className="priority-item"
                to={"/app/tickets?priority=" + p}
              >
                <span className={"chip " + p}>
                  <i aria-hidden="true" /> {p} {priorityNames[p]}
                </span>
                <strong>{d.priority[p]}</strong>
                <progress className={"priority-meter " + p} aria-label={`${p} ${priorityNames[p]}`} max={total || 1} value={d.priority[p]} />
              </Link>
            ))}
          </div>
          <div className="console-resolution">
            <div className="console-resolution-head"><span>Resolved or closed share</span><strong>{total ? `${completedShare}%` : "—"}</strong></div>
            <progress aria-label="Resolved or closed share" max={total || 1} value={completed} />
            <small>{completed} of {total} active tickets</small>
          </div>
        </section>
      </div>
      <section className="panel recent console-recent">
        <div className="panel-head">
          <div>
            <h2>Recent tickets</h2>
            <small>Latest requests in your workspace</small>
          </div>
          <Link to="/app/tickets">
            View all <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <TicketTable rows={d.recent} returnTo="/app/dashboard" />
      </section>
    </>
  );
}
