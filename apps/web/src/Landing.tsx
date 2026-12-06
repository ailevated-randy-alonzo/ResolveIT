import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useScrollReveal } from "./useScrollReveal";
import { useScrollProgress } from "./useScrollProgress";
import LandingParticles, { type ParticleMotion } from "./LandingParticles";
import {
  ArrowRight, ArrowUpRight, BookOpen, CheckCheck, ClipboardList,
  Headphones, LayoutDashboard, ShieldCheck, Ticket, Users, Activity, ArrowDown, ArrowUp, Check, ChevronDown, Clock3, LockKeyhole, Sparkles, Search,
} from "lucide-react";
import { Brand } from "./lib";
import { ThemeToggle } from "./theme";

const features = [
  { icon: Ticket, title: "Every ticket, accounted for", text: "Track requests from submission to closure. Prioritize incidents, assign technicians and keep conversations in context." },
  { icon: LayoutDashboard, title: "Operational visibility", text: "See ticket activity, open work and status distribution in a single workspace, with direct access to the underlying records." },
  { icon: BookOpen, title: "Knowledge that scales", text: "Publish searchable troubleshooting guides so support teams and requesters can find practical answers." },
  { icon: ShieldCheck, title: "Accountable administration", text: "Manage role-based access, ticket categories and recorded administrative changes through dedicated controls." },
];

const roles = [
  { icon: Users, title: "Requesters", text: "Submit requests, follow progress and confirm resolutions." },
  { icon: Headphones, title: "Technicians", text: "Claim and manage work, document actions and share knowledge." },
  { icon: ClipboardList, title: "Administrators", text: "Coordinate service delivery, manage access and review audit history." },
];

const previewModes = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "tickets", label: "Ticket queue", icon: Ticket },
  { id: "knowledge", label: "Knowledge base", icon: BookOpen },
] as const;

const sampleTickets = [
  { reference: "RIT-000128", subject: "VPN connection issue", category: "Network & VPN", priority: "P2 High", status: "In progress", person: "Rowan Finch", initials: "RF" },
  { reference: "RIT-000127", subject: "Account access request", category: "Account & Access", priority: "P3 Medium", status: "Open", person: "Unassigned", initials: "—" },
  { reference: "RIT-000126", subject: "Outlook synchronization", category: "Email & Collaboration", priority: "P3 Medium", status: "Resolved", person: "Casey Reed", initials: "CR" },
];

function ProductPreview() {
  const [mode, setMode] = useState<(typeof previewModes)[number]["id"]>("overview");
  return (
    <figure id="product-preview" className="landing-preview" data-scroll-reveal="preview">
      <div className="lp-tour-bar">
        <div className="lp-tour-label"><span className="lp-live-dot" /> Interactive product tour</div>
        <div className="lp-tour-switch" role="group" aria-label="Product preview view">
          {previewModes.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} aria-pressed={mode === id} aria-controls="lp-preview-content" onClick={() => setMode(id)}>
              <Icon aria-hidden="true" />{label}
            </button>
          ))}
        </div>
      </div>
      <div className="lp-window" id="lp-preview-content" aria-hidden="true">
        <div className="lp-window-top">
          <div className="lp-window-dots"><i /><i /><i /></div>
          <span>ResolveIT / Workspace</span>
          <span className="lp-example">Example</span>
        </div>
        <div className="lp-console">
          <aside className="lp-console-nav">
            <Brand />
            <span>WORKSPACE</span>
            <div className={mode === "overview" ? "lp-nav-active" : undefined}><LayoutDashboard /> Overview</div>
            <div className={mode === "tickets" ? "lp-nav-active" : undefined}><Ticket /> All tickets</div>
            <div className={mode === "knowledge" ? "lp-nav-active" : undefined}><BookOpen /> Knowledge base</div>
            <span>ADMINISTRATION</span>
            <div><Users /> Users</div>
            <div><ClipboardList /> Audit log</div>
          </aside>
          <div className="lp-console-main">
            {mode === "overview" ? <>
            <div className="lp-console-title"><strong>Service overview</strong><span>Last 7 days · UTC</span></div>
            <div className="lp-metrics">
              <div><span>Total tickets</span><b>128</b></div>
              <div><span>Open work</span><b>34</b></div>
              <div><span>Pending</span><b>12</b></div>
              <div><span>Completed</span><b>82</b></div>
            </div>
            <div className="lp-visuals">
              <div className="lp-graph"><strong>Ticket activity</strong>
                <svg viewBox="0 0 340 124" preserveAspectRatio="none" role="presentation">
                  {[12, 36, 60, 84, 108].map(y => <path key={y} d={`M0 ${y} H340`} stroke="#353c49" strokeDasharray="3 4" />)}
                  <path d="M0 95 L56 69 L112 85 L168 42 L224 60 L280 18 L340 44 V108 H0 Z" fill="#2563eb" opacity=".22" />
                  <path className="lp-chart-trace" pathLength={1} d="M0 95 L56 69 L112 85 L168 42 L224 60 L280 18 L340 44" fill="none" stroke="#80b5ff" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
                </svg>
                <div className="lp-days"><span>Mon</span><span>Wed</span><span>Fri</span><span>Sun</span></div>
              </div>
              <div className="lp-breakdown"><strong>Status breakdown</strong>
                {[["Open", 22, "#80b5ff"], ["In progress", 12, "#c4b5fd"], ["Pending", 12, "#f5c778"], ["Completed", 82, "#8bd58c"]].map(([label, count, color]) => (
                  <div className="lp-bar" key={label}><div><span>{label}</span><b>{count}</b></div><i><span style={{ width: `${Number(count) / 128 * 100}%`, backgroundColor: String(color) }} /></i></div>
                ))}
              </div>
            </div>
            <div className="lp-incidents"><strong>Recent tickets</strong>
              <div><code>RIT-000128</code><span>VPN connection issue</span><small className="lp-pending">In progress</small></div>
              <div><code>RIT-000127</code><span>Account access request</span><small>Open</small></div>
              <div><code>RIT-000126</code><span>Outlook synchronization</span><small className="lp-complete">Resolved</small></div>
            </div>
            </> : mode === "tickets" ? <div className="lp-tour-detail">
              <div className="lp-console-title"><strong>All tickets</strong><span>Current requests</span></div>
              <div className="lp-sample-search"><Search size={14} /> Search tickets <span>All statuses</span></div>
              <div className="lp-sample-table">
                <div className="lp-sample-table-head"><span>Ticket</span><span>Priority</span><span>Status</span><span>Assignee</span></div>
                {sampleTickets.map((ticket) => <div className="lp-sample-row" key={ticket.reference}>
                  <div><code>{ticket.reference}</code><strong>{ticket.subject}</strong><small>{ticket.category}</small></div>
                  <span className="lp-sample-pill">{ticket.priority}</span>
                  <span className="lp-sample-status" data-status={ticket.status}>{ticket.status}</span>
                  <span className="lp-sample-person"><i>{ticket.initials}</i>{ticket.person}</span>
                </div>)}
              </div>
            </div> : <div className="lp-tour-detail">
              <div className="lp-console-title"><strong>Knowledge base</strong><span>Published guides</span></div>
              <div className="lp-sample-search"><Search size={14} /> Find troubleshooting guides <span>All categories</span></div>
              <div className="lp-sample-guides">
                {[
                  ["Network & VPN", "Reconnect a dropped VPN session", "Check connectivity, reconnect your client and verify access."],
                  ["Account & Access", "Restore access to a shared folder", "Confirm permissions and reconnect the mapped drive."],
                  ["Hardware", "Diagnose an external monitor", "Inspect cables, display settings and input sources."],
                ].map(([category, title, description]) => <div key={title}>
                  <BookOpen size={19} /><small>{category}</small><strong>{title}</strong><p>{description}</p>
                  <span>Read guide <ArrowUpRight size={12} /></span>
                </div>)}
              </div>
            </div>}
          </div>
        </div>
      </div>
      <figcaption>Interactive workspace preview · Illustrative records, not live metrics</figcaption>
      <p className="lp-tour-description" role="status">{mode === "overview" ? "Overview: monitor open work, activity and ticket distribution." : mode === "tickets" ? "Ticket queue: review requests, priorities, statuses and assignments." : "Knowledge base: discover published troubleshooting guides."}</p>
    </figure>
  );
}

const lifecycle = [
  { icon: Ticket, number: "01", title: "Report", text: "Capture the issue with context, impact and urgency.", detail: "Request submitted" },
  { icon: Headphones, number: "02", title: "Resolve", text: "Assign the right technician, collaborate and document the fix.", detail: "Work in progress" },
  { icon: CheckCheck, number: "03", title: "Restore", text: "Record the resolution and let the requester confirm closure.", detail: "Resolution confirmed" },
];

const questions = [
  ["What is ResolveIT?", "ResolveIT is an IT service desk for submitting, tracking, assigning and resolving support requests, with a searchable knowledge base and role-based workspaces."],
  ["Who can use the workspace?", "Requesters can submit and follow their own tickets. Technicians manage support work and knowledge articles within their permissions. Administrators manage accounts, categories and audit history."],
  ["Can I track the status of my request?", "Yes. Open your ticket to view its current status, public conversation and relevant recorded updates."],
  ["Is the product preview connected to live ticket data?", "No. This public preview uses illustrative sample records. Sign in to access your real workspace and authorized records."],
];

function CapabilityVisual({ index }: { index: number }) {
  if (index === 0) return <div className="site-demo site-ticket" aria-hidden="true">
    <div className="site-demo-head"><code>RIT-000128</code><span className="site-tag amber">P2 High</span></div>
    <strong>VPN connection issue</strong><span>Network &amp; VPN</span>
    <div className="site-timeline"><span><i /> Reported</span><span><i /> Assigned</span><span><i /> In progress</span><span><i /> Resolved</span></div>
  </div>;
  if (index === 1) return <div className="site-demo site-analytics" aria-hidden="true">
    <div className="site-demo-head"><span>Ticket activity</span><Activity /></div>
    <svg viewBox="0 0 270 90" role="presentation"><path d="M0 20H270 M0 45H270 M0 70H270" stroke="currentColor" opacity=".12"/><path d="M0 69L45 50L90 58L135 30L180 43L225 14L270 25V90H0Z" fill="#2563eb" opacity=".15"/><path d="M0 69L45 50L90 58L135 30L180 43L225 14L270 25" stroke="#60a5fa" strokeWidth="2.5" fill="none"/></svg>
  </div>;
  if (index === 2) return <div className="site-demo site-docs" aria-hidden="true">{["Reconnect a dropped VPN session", "Restore access to a shared folder", "Diagnose an external monitor"].map(title => <div key={title}><BookOpen/><span>{title}</span><ArrowUpRight/></div>)}</div>;
  return <div className="site-demo site-access" aria-hidden="true">{[["AV","Administrator"],["RF","Technician"],["ML","Requester"]].map(([initials, role]) => <div key={role}><b>{initials}</b><span>{role}</span><ShieldCheck/></div>)}</div>;
}

export default function Landing({ signedIn }: { signedIn: boolean }) {
  const content = useRef<HTMLElement>(null);
  useScrollReveal(content);
  const progress = useScrollProgress();
  const [particleMotion, setParticleMotion] = useState<ParticleMotion>(() => {
    try {
      const value = localStorage.getItem("resolveit.particle-motion");
      return value === "on" || value === "off" ? value : "system";
    } catch { return "system"; }
  });
  function changeParticleMotion(mode: ParticleMotion) {
    setParticleMotion(mode);
    try { localStorage.setItem("resolveit.particle-motion", mode); } catch { /* use the in-memory preference */ }
  }
  const destination = signedIn ? "/app/dashboard" : "/login";
  const action = signedIn ? "Open workspace" : "Sign in";
  return (
    <div className="landing" id="landing-top">
      <LandingParticles mode={particleMotion} />
      <a className="skip" href="#landing-main">Skip to content</a>
      <header className="landing-header">
        <div className="landing-scroll-track" aria-hidden="true"><div ref={progress} className="landing-scroll-progress" /></div>
        <div className="landing-wrap landing-nav">
          <Link className="landing-brand" to="/" aria-label="ResolveIT home"><Brand /></Link>
          <nav aria-label="Product navigation" className="landing-links"><a href="#product">Product</a><a href="#features">Capabilities</a><a href="#teams">For your team</a><a href="#how-it-works" className="landing-nav-extra">How it works</a></nav>
          <div className="landing-actions"><ThemeToggle /><Link className="landing-signin" to={destination}>{action}<ArrowUpRight aria-hidden="true" /></Link>{!signedIn && <Link className="button primary landing-start" to="/register">Get started<ArrowRight aria-hidden="true" /></Link>}</div>
        </div>
      </header>
      <main ref={content} id="landing-main" tabIndex={-1}>
        <section className="landing-hero landing-wrap" id="product">
          <div className="landing-hero-copy" data-scroll-reveal="hero">
            <span className="landing-hero-badge"><span className="lp-live-dot" /> THE IT SERVICE OPERATIONS WORKSPACE <ArrowUpRight size={13} aria-hidden="true" /></span>
            <h1>Resolve issues.<br/><em>Move work forward.</em></h1>
            <p>Bring tickets, people and knowledge into one focused workspace. From the first request to the final resolution, give IT support a clearer way to work.</p>
            <div className="landing-cta"><Link className="button primary" to={destination}>{signedIn ? "Open workspace" : "Access workspace"}<ArrowRight aria-hidden="true" /></Link><a className="button landing-secondary" href="#features">Explore the platform<ArrowUpRight aria-hidden="true" /></a></div>
          </div>
          <div className="landing-hero-tools">
            <a className="landing-scroll-cue" href="#product-preview"><ArrowDown size={15} aria-hidden="true" /> Explore the workspace</a>
            <button className="landing-motion-toggle" type="button" aria-pressed={particleMotion === "on"} onClick={() => changeParticleMotion(particleMotion === "on" ? "system" : "on")}><Sparkles size={15} aria-hidden="true" />{particleMotion === "on" ? "Effects enabled" : "Enable interactive effects"}</button>
          </div>
          <ProductPreview />
          <div className="landing-trust" data-scroll-reveal="" role="group" aria-label="Platform capabilities"><span><Ticket aria-hidden="true" /> End-to-end ticket management</span><span><LayoutDashboard aria-hidden="true" /> Operational visibility</span><span><ShieldCheck aria-hidden="true" /> Role-based access</span></div>
        </section>
        <section id="features" className="landing-section landing-wrap">
          <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">01 / THE PLATFORM</span><h2>Everything your service desk needs.<br/>Nothing in its way.</h2><p>Purpose-built tools for the everyday work of IT support.</p></div>
          <div className="landing-feature-grid">{features.map(({ icon: Icon, title, text }, i) => <article className="landing-feature" data-scroll-reveal="card" key={title}><div className="landing-feature-copy"><div className="landing-icon"><Icon aria-hidden="true" /></div><h3>{title}</h3><p>{text}</p></div><CapabilityVisual index={i}/></article>)}</div>
          <p className="site-caption">Illustrative feature previews · Example records</p>
        </section>
        <section id="how-it-works" className="landing-section landing-wrap">
          <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">02 / THE WORKFLOW</span><h2>From first report<br/>to final resolution.</h2><p>Every stage has a clear next step, with the context your support team needs.</p></div>
          <div className="landing-lifecycle">
            {lifecycle.map(({ icon: Icon, number, title, text, detail }) => <article className="landing-lifecycle-step" key={number} data-scroll-reveal="card">
              <div className="lifecycle-step-top"><span>{number}</span><Icon aria-hidden="true" /></div>
              <h3>{title}</h3><p>{text}</p>
              <div className="lifecycle-event"><span className="lp-live-dot" />{detail}</div>
            </article>)}
          </div>
        </section>
        <section id="teams" className="landing-section landing-wrap">
          <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">03 / THE PEOPLE</span><h2>One workspace.<br/>Three perspectives.</h2><p>Keep everyone connected through the same support lifecycle.</p></div>
          <div className="landing-role-grid">{roles.map(({ icon: Icon, title, text }, i) => <article className="landing-role" data-scroll-reveal="card" key={title}><span className="landing-role-number">0{i + 1} / ROLE</span><Icon aria-hidden="true" /><h3>{title}</h3><p>{text}</p><ul className="landing-role-benefits">{[["Submit a support request", "Follow ticket progress", "Confirm resolution"], ["Claim and manage tickets", "Collaborate with internal notes", "Create troubleshooting guides"], ["Manage account access", "Organize ticket categories", "Review recorded audit events"]][i].map(benefit => <li key={benefit}><Check size={15} aria-hidden="true" />{benefit}</li>)}</ul></article>)}</div>
        </section>
        <section className="landing-section landing-wrap landing-confidence">
          <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">04 / BUILT WITH INTENT</span><h2>Clarity at every level.</h2><p>Designed for accountable support, without losing sight of the people behind each request.</p></div>
          <div className="confidence-grid" data-scroll-reveal="">
            <div><LockKeyhole aria-hidden="true" /><strong>Role-based access</strong><span>Workspace actions follow your assigned role.</span></div>
            <div><Clock3 aria-hidden="true" /><strong>Traceable history</strong><span>Ticket events and administrative changes are recorded.</span></div>
            <div><BookOpen aria-hidden="true" /><strong>Shared knowledge</strong><span>Published guides make practical answers easier to find.</span></div>
          </div>
        </section>
        <section id="faq" className="landing-section landing-wrap landing-faq">
          <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">05 / QUESTIONS</span><h2>Good to know.</h2><p>A closer look at how ResolveIT works.</p></div>
          <div className="landing-faq-list" data-scroll-reveal="">
            {questions.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown aria-hidden="true" /></summary><p>{answer}</p></details>)}
          </div>
        </section>
        <section className="landing-wrap landing-bottom" data-scroll-reveal="closing"><div><span className="landing-kicker"><CheckCheck aria-hidden="true"/> BUILT FOR IT SUPPORT</span><h2>Report. Resolve. Restore.</h2><p>A more focused way to manage the work that keeps IT running.</p></div><Link className="button primary" to={signedIn ? destination : "/register"}>{signedIn ? "Open workspace" : "Create an account"}<ArrowRight aria-hidden="true" /></Link></section>
      </main>
      <footer className="landing-footer">
        <div className="landing-wrap footer-inner">
          <div className="footer-grid">
            <div className="footer-brand-block">
              <Link className="landing-brand" to="/" aria-label="ResolveIT home"><Brand /></Link>
              <p>Report. Resolve. Restore.</p>
              <span>One focused workspace for IT requests, service operations and shared knowledge.</span>
              <Link className="footer-workspace" to={destination}>{action}<ArrowUpRight size={15} aria-hidden="true" /></Link>
            </div>
            <nav className="footer-links" aria-label="Footer product">
              <h3>Product</h3>
              <a href="#product-preview">Workspace preview</a>
              <a href="#features">Platform capabilities</a>
              <a href="#teams">For your team</a>
              <a href="#how-it-works">How it works</a>
              <a href="#faq">Frequently asked questions</a>
            </nav>
            <nav className="footer-links" aria-label="Footer workspace">
              <h3>Workspace</h3>
              {signedIn ? <>
                <Link to="/app/dashboard">Service overview</Link>
                <Link to="/app/tickets">Tickets</Link>
                <Link to="/app/settings">Account settings</Link>
              </> : <>
                <Link to="/login">Sign in</Link>
                <Link to="/register">Create an account</Link>
              </>}
            </nav>
            <nav className="footer-links" aria-label="Footer support">
              <h3>Support</h3>
              {signedIn ? <>
                <Link to="/app/knowledge">Knowledge base</Link>
                <Link to="/app/tickets/new">Submit a request</Link>
              </> : <Link to="/login">Sign in for support</Link>}
              <a href="#landing-top">Back to top <ArrowUp size={14} aria-hidden="true" /></a>
            </nav>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} ResolveIT. All rights reserved.</span>
            <span className="footer-tagline">Built for IT service operations</span>
            <label className="footer-motion">Particle motion
              <select value={particleMotion} onChange={(event) => {
                const mode = event.target.value as ParticleMotion;
                changeParticleMotion(mode);
              }}>
                <option value="system">System preference</option>
                <option value="on">On</option>
                <option value="off">Off</option>
              </select>
            </label>
          </div>
        </div>
      </footer>
    </div>
  );
}
