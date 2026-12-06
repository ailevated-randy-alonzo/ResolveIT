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
      color: "purple",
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

  return (
    <>
      {header}
      <div className="section-label">
        <span className="live-dot" aria-hidden="true" />
        Workspace metrics <span className="divider" aria-hidden="true" />{" "}
        <span>{scope}</span>
      </div>
      <div className="stats">
        {stats.map(({ icon: I, ...s }) => (
          <Link className="stat" key={s.name} to={s.to}>
            <span className={"icon-tile " + s.color} aria-hidden="true">
              <I />
            </span>
            <div>
              <span>{s.name}</span>
              <strong>{s.value}</strong>
            </div>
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
      <div className="charts">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Ticket activity</h2>
              <small>Tickets created per day ({activityTotal} in period)</small>
            </div>
            <span className="period-pill">
              <Activity size={13} aria-hidden="true" />
              Last 7 days (UTC)
            </span>
          </div>
          <div className="chart" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={d.activity}
                margin={{ left: 0, right: 12, top: 12, bottom: 4 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="day"
                  tickFormatter={formatUtcDay}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#475569", fontSize: 12 }}
                />
                <YAxis
                  width={40}
                  domain={[0, (dataMax: number) => Math.max(1, dataMax)]}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#475569", fontSize: 12 }}
                />
                <Tooltip
                  isAnimationActive={false}
                  labelFormatter={(label) => formatUtcDay(String(label)) + " (UTC)"}
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    fontSize: 12.5,
                    boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
                  }}
                />
                <Area
                  dataKey="count"
                  name="Tickets created"
                  type="linear"
                  stroke="#1d4ed8"
                  strokeWidth={2.25}
                  fill="#dbeafe"
                  fillOpacity={0.55}
                  isAnimationActive={false}
                  dot={{ r: 3, fill: "#ffffff", strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: "#1d4ed8" }}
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
            <div className="chart-table">
              {d.activity.map((x) => (
                <div key={x.day}>
                  <strong>{formatUtcDay(x.day)}</strong>: {x.count}
                </div>
              ))}
            </div>
          </details>
        </section>
        <section className="panel">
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
      </div>
      <section className="panel recent">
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
      <section className="panel">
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
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
