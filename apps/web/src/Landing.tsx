import { memo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Link } from "react-router-dom";
import { useScrollReveal } from "./useScrollReveal";
import { useScrollProgress } from "./useScrollProgress";
import { useLandingNavigation } from "./useLandingNavigation";
import LandingParticles, { type ParticleMotion } from "./LandingParticles";
import {
  ArrowRight, ArrowUpRight, BookOpen, CheckCheck, ClipboardList,
  Headphones, LayoutDashboard, ShieldCheck, Ticket, Users, Activity, ArrowDown, ArrowUp, Check, ChevronDown, Clock3, LockKeyhole, Sparkles, Search, CircleCheck, MessageSquare,
} from "lucide-react";
import { Brand, type User } from "./lib";
import { ThemeToggle } from "./theme";
import { PriorityLab, LandingFAQ, DeveloperProfiles, ClientInquiry } from "./LandingLab";
import { LandingJourney } from "./LandingJourney";
import { LandingCaseStudy } from "./LandingCaseStudy";
import { MotionMetric, useNavigationIndicator } from "./LandingMotion";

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
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [category, setCategory] = useState("All categories");
  const [openGuide, setOpenGuide] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<string | null>(null);
  const ticketDetail = sampleTickets.find(ticket => ticket.reference === selectedTicket);
  const guides = [
    { category: "Network & VPN", title: "Reconnect a dropped VPN session", description: "Check connectivity, reconnect your client and verify access.", steps: ["Confirm that your internet connection works.", "Reconnect using your organization's approved VPN client.", "Verify access to an authorized internal resource. If the issue persists, contact support."] },
    { category: "Account & Access", title: "Restore access to a shared folder", description: "Confirm permissions and reconnect the mapped drive.", steps: ["Check that you are using your authorized account.", "Confirm network or VPN connectivity.", "Ask your service desk to verify permissions if access remains unavailable."] },
    { category: "Hardware", title: "Diagnose an external monitor", description: "Inspect cables, display settings and input sources.", steps: ["Check monitor power and the selected input source.", "Reconnect the display cable securely.", "Open display settings and detect the monitor. Contact support if it remains unavailable."] },
  ];
  const matches = (value: string) => value.toLowerCase().includes(query.trim().toLowerCase());
  const visibleTickets = sampleTickets.filter(ticket => (status === "All statuses" || ticket.status === status) && matches([ticket.reference, ticket.subject, ticket.category, ticket.person].join(" ")));
  const visibleGuides = guides.filter(guide => (category === "All categories" || guide.category === category) && matches([guide.title, guide.category, guide.description].join(" ")));
  function switchPreview(next: (typeof previewModes)[number]["id"]) {
    setMode(next);
    setQuery("");
    setStatus("All statuses");
    setCategory("All categories");
    setOpenGuide(null);
    setSelectedTicket(null);
  }
  function inspectTicket(reference: string) {
    switchPreview("tickets");
    setSelectedTicket(reference);
  }
  return (
    <figure id="product-preview" className="landing-preview" data-scroll-reveal="preview">
      <div className="lp-tour-bar">
        <div className="lp-tour-label"><span className="lp-live-dot" /><div><strong>Explore the product</strong><small>Switch views, search records and open a sample ticket.</small></div></div>
        <div className="lp-tour-switch" role="group" aria-label="Product preview view" data-view={mode}>
          {previewModes.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} aria-pressed={mode === id} aria-controls="lp-preview-content" onClick={() => switchPreview(id)}>
              <Icon aria-hidden="true" />{label}
            </button>
          ))}
        </div>
      </div>
      <div className="lp-window" id="lp-preview-content" role="region" aria-label="Illustrative workspace">
        <div className="lp-window-top">
          <div className="lp-window-dots"><i /><i /><i /></div>
          <span>ResolveIT / Workspace</span>
          <span className="lp-example">Interactive demo</span>
        </div>
        <div className="lp-console">
          <aside className="lp-console-nav">
            <Brand />
            <span>WORKSPACE</span>
            {previewModes.map(({ id, label, icon: Icon }) => <button type="button" key={id} aria-pressed={mode === id} className={mode === id ? "lp-nav-active" : undefined} onClick={() => switchPreview(id)}><Icon aria-hidden="true" />{label}</button>)}
            <span className="lp-preview-note">Sample workspace only</span>
          </aside>
          <div className="lp-console-main">
            {mode === "overview" ? <>
            <div className="lp-console-title"><strong>Service overview</strong><span>Last 7 days · UTC</span></div>
            <div className="lp-metrics">
              <div><span>Total tickets</span><MotionMetric value={128} /><small>All statuses</small></div>
              <div><span>Open work</span><MotionMetric value={34} /><small>27% of total</small></div>
              <div><span>Pending</span><MotionMetric value={12} /><small>9% of total</small></div>
              <div><span>Completed</span><MotionMetric value={82} /><small>64% of total</small></div>
            </div>
            <div className="lp-visuals">
              <div className="lp-graph"><strong>Ticket activity</strong>
                <svg viewBox="0 0 340 124" preserveAspectRatio="none" role="img" aria-label="Illustrative ticket activity chart">
                  {[12, 36, 60, 84, 108].map(y => <path key={y} d={`M0 ${y} H340`} stroke="#353c49" strokeDasharray="3 4" />)}
                  <path d="M0 95 L56 69 L112 85 L168 42 L224 60 L280 18 L340 44 V108 H0 Z" fill="#2563eb" opacity=".22" />
                  <path className="lp-chart-trace" pathLength={1} d="M0 95 L56 69 L112 85 L168 42 L224 60 L280 18 L340 44" fill="none" stroke="#80b5ff" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
                </svg>
                <div className="lp-days"><span>Mon</span><span>Wed</span><span>Fri</span><span>Sun</span></div>
              </div>
              <div className="lp-breakdown"><strong>Status breakdown</strong>
                {[["Open", 22, "#80b5ff"], ["In progress", 12, "#4f91f7"], ["Pending", 12, "#f5c778"], ["Completed", 82, "#8bd58c"]].map(([label, count, color]) => (
                  <div className="lp-bar" key={label}><div><span>{label}</span><b>{count}</b></div><i><span style={{ width: `${Number(count) / 128 * 100}%`, backgroundColor: String(color) }} /></i></div>
                ))}
              </div>
            </div>
            <div className="lp-incidents"><strong>Recent tickets</strong>
              {sampleTickets.map(ticket => <button className="lp-recent-link" type="button" key={ticket.reference} onClick={()=>inspectTicket(ticket.reference)}><code>{ticket.reference}</code><span>{ticket.subject}</span><small className={ticket.status==="Resolved"?"lp-complete":ticket.status==="In progress"?"lp-pending":undefined}>{ticket.status}</small><ArrowRight size={14} aria-hidden="true"/></button>)}
            </div>
            </> : mode === "tickets" ? <div className="lp-tour-detail">
              <div className="lp-console-title"><strong>All tickets</strong><span>Current requests</span></div>
              <div className="lp-sample-search">
                <div className="lp-search-field"><Search size={16} aria-hidden="true"/><input aria-label="Search sample tickets" placeholder="Search sample tickets" value={query} onChange={event => setQuery(event.target.value)} /></div>
                <select aria-label="Filter sample ticket status" value={status} onChange={event => setStatus(event.target.value)}>{["All statuses", "Open", "In progress", "Resolved"].map(value => <option key={value}>{value}</option>)}</select>
              </div>
              <div className="lp-results"><p className="lp-result-count" role="status">{visibleTickets.length} of {sampleTickets.length} example tickets</p>{(query || status !== "All statuses") && <button type="button" onClick={() => {setQuery(""); setStatus("All statuses");}}>Clear filters</button>}</div>
              <div className="lp-sample-table">
                <div className="lp-sample-table-head"><span>Ticket</span><span>Priority</span><span>Status</span><span>Assignee</span></div>
                {visibleTickets.map((ticket) => <div className="lp-sample-row" key={ticket.reference}>
                  <div><code>{ticket.reference}</code><button type="button" className="lp-ticket-link" onClick={()=>setSelectedTicket(ticket.reference)} aria-expanded={selectedTicket===ticket.reference}>{ticket.subject}<ArrowUpRight size={12} aria-hidden="true"/></button><small>{ticket.category}</small></div>
                  <span className="lp-sample-pill" data-priority={ticket.priority.slice(0,2)}>{ticket.priority}</span>
                  <span className="lp-sample-status" data-status={ticket.status}>{ticket.status}</span>
                  <span className="lp-sample-person"><i>{ticket.initials}</i>{ticket.person}</span>
                </div>)}
                {visibleTickets.length === 0 && <p className="lp-preview-empty">No matching sample tickets. Try another search or status.</p>}
              </div>
              {ticketDetail && visibleTickets.includes(ticketDetail) && <section key={ticketDetail.reference} className="lp-ticket-inspector" aria-label="Sample ticket details">
                <div className="lp-inspector-head"><div><code>{ticketDetail.reference}</code><h3>{ticketDetail.subject}</h3></div><button type="button" onClick={()=>setSelectedTicket(null)}>Close details</button></div>
                <dl><div><dt>Status</dt><dd>{ticketDetail.status}</dd></div><div><dt>Priority</dt><dd>{ticketDetail.priority}</dd></div><div><dt>Category</dt><dd>{ticketDetail.category}</dd></div><div><dt>Assignee</dt><dd>{ticketDetail.person}</dd></div></dl>
                <p>{ticketDetail.reference==="RIT-000128"?"The VPN connection drops intermittently. A technician is reviewing connection logs.":ticketDetail.reference==="RIT-000127"?"The requester needs help accessing their account. This example is waiting for assignment.":"Email synchronization was restored after troubleshooting. The example is marked resolved."}</p>
                <small>Illustrative ticket · No live data or edits</small>
              </section>}
            </div> : <div className="lp-tour-detail">
              <div className="lp-console-title"><strong>Knowledge base</strong><span>Published guides</span></div>
              <div className="lp-sample-search">
                <div className="lp-search-field"><Search size={16} aria-hidden="true"/><input aria-label="Search sample guides" placeholder="Find troubleshooting guides" value={query} onChange={event => setQuery(event.target.value)} /></div>
                <select aria-label="Filter sample guide category" value={category} onChange={event => setCategory(event.target.value)}>{["All categories", ...guides.map(guide => guide.category)].map(value => <option key={value}>{value}</option>)}</select>
              </div>
              <div className="lp-results"><p className="lp-result-count" role="status">{visibleGuides.length} of {guides.length} example guides</p>{(query || category !== "All categories") && <button type="button" onClick={() => {setQuery(""); setCategory("All categories"); setOpenGuide(null);}}>Clear filters</button>}</div>
              <div className="lp-sample-guides">
                {visibleGuides.map(guide => <div key={guide.title}>
                  <BookOpen size={21} aria-hidden="true" /><small>{guide.category}</small><strong>{guide.title}</strong><p>{guide.description}</p>
                  <button type="button" aria-expanded={openGuide === guide.title} onClick={() => setOpenGuide(openGuide === guide.title ? null : guide.title)}>{openGuide === guide.title ? "Close guide" : "Read guide"}<ChevronDown size={14} aria-hidden="true" /></button>
                  {openGuide === guide.title && <ol>{guide.steps.map(step => <li key={step}>{step}</li>)}</ol>}
                </div>)}
              </div>
              {visibleGuides.length === 0 && <p className="lp-preview-empty">No matching sample guides. Try another search or category.</p>}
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

const incidentScenes = [
  { title: "Request received", status: "Open", person: "Morgan Lane", initials: "ML", label: "Requester", message: "I can connect to Wi-Fi, but the VPN keeps disconnecting.", detail: "Impact: High · Urgency: Medium", icon: Ticket },
  { title: "Technician investigating", status: "In progress", person: "Rowan Finch", initials: "RF", label: "Technician", message: "I’m checking the VPN configuration and connection logs.", detail: "Assigned to Rowan Finch", icon: Headphones },
  { title: "Resolution confirmed", status: "Closed", person: "Morgan Lane", initials: "ML", label: "Requester", message: "The connection is stable now. Everything is working again.", detail: "Requester confirmed the fix", icon: CircleCheck },
] as const;

function IncidentStory() {
  const [step, setStep] = useState(0);
  function moveLight(event: ReactPointerEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (event.pointerType === "touch" || el.closest(".landing")?.getAttribute("data-reveal-motion") !== "on") return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--hero-x", ((event.clientX - rect.left) / rect.width * 100).toFixed(1) + "%");
    el.style.setProperty("--hero-y", ((event.clientY - rect.top) / rect.height * 100).toFixed(1) + "%");
    el.style.setProperty("--depth-x", ((event.clientX - rect.left) / rect.width * 12 - 6).toFixed(1) + "px");
    el.style.setProperty("--depth-y", ((event.clientY - rect.top) / rect.height * 12 - 6).toFixed(1) + "px");
  }
  const scene = incidentScenes[step];
  const SceneIcon = scene.icon;
  return <div className="signature-scene" data-scroll-reveal="preview">
    <div className="signature-scene-frame" onPointerMove={moveLight} onPointerLeave={event=>{for (const key of ["--hero-x","--hero-y","--depth-x","--depth-y"]) event.currentTarget.style.removeProperty(key);}}>
      <div className="signature-scene-grid" aria-hidden="true" /><div className="cinematic-depth" aria-hidden="true"><i/><i/><i/></div>
      <div className="signature-scene-top"><span><Activity size={18} aria-hidden="true" /> A REQUEST IN MOTION</span><span className="signature-example">INTERACTIVE DEMO</span></div><div className="signature-scene-intro"><strong>One ticket. A clear path forward.</strong><span>Choose a stage to see what happens next.</span></div>

      <div className="signature-story-progress" aria-hidden="true">{lifecycle.map(({title}, index) => <span key={title} data-complete={index <= step}/>)}</div>
      <div className="signature-ticket">
        <div className="signature-ticket-head"><span>RIT-000128</span><span className="signature-ticket-priority">P2 High</span></div>
        <h2>VPN connection issue</h2>
        <p>Network &amp; VPN</p>
        <div key={scene.status} className="signature-status" data-status={scene.status}><SceneIcon size={15} aria-hidden="true" />{scene.status}</div>
        <div className="signature-message" key={step}>
          <div className="signature-person"><span>{scene.initials}</span><div><strong>{scene.person}</strong><small>{scene.label}</small></div><MessageSquare size={16} aria-hidden="true" /></div>
          <p>{scene.message}</p>
        </div>
        <div className="signature-ticket-meta"><Check size={14} aria-hidden="true"/>{scene.detail}</div>
      </div>
      <div className="signature-stage-caption" aria-live="polite"><span>0{step + 1} / 03</span><strong>{scene.title}</strong></div>
      <div className="signature-stage-control" role="group" aria-label="Illustrative incident stages">
        {lifecycle.map(({ title, icon: Icon }, index) => <button type="button" key={title} aria-pressed={step === index} onClick={() => setStep(index)}><Icon size={16} aria-hidden="true"/><span>{title}</span></button>)}
      </div>
    </div>
    <p className="signature-scene-caption">Explore a sample incident from report to closure.</p>
  </div>;
}

function Landing({ signedIn, role }: { signedIn: boolean; role?: User["role"] }) {
  const content = useRef<HTMLElement>(null);
  const progress = useScrollProgress();
  const activeSection = useLandingNavigation(content);
  const navIndicator = useNavigationIndicator(activeSection);
  const [particleMotion, setParticleMotion] = useState<ParticleMotion>(() => {
    try {
      const value = localStorage.getItem("resolveit.particle-motion");
      return value === "on" || value === "off" ? value : "system";
    } catch { return "system"; }
  });
  useScrollReveal(content, particleMotion);
  function changeParticleMotion(mode: ParticleMotion) {
    setParticleMotion(mode);
    try { localStorage.setItem("resolveit.particle-motion", mode); } catch { /* use the in-memory preference */ }
  }
  const destination = signedIn ? "/app/dashboard" : "/login";
  const action = signedIn ? "Open workspace" : "Sign in";
  const workspaceHref = (path: string) => signedIn ? path : "/login";
  const featureActions = [
    { label: "Open tickets", href: workspaceHref("/app/tickets") },
    { label: "View service overview", href: destination },
    { label: "Browse knowledge", href: workspaceHref("/app/knowledge") },
    { label: role === "ADMIN" ? "Manage access" : "View your account", href: workspaceHref(role === "ADMIN" ? "/app/admin/users" : "/app/settings") },
  ];
  return (
    <div className="landing" id="landing-top">
      <LandingParticles mode={particleMotion} />
      <a className="skip" href="#landing-main">Skip to content</a>
      <header className="landing-header">
        <div className="landing-scroll-track" aria-hidden="true"><div ref={progress} className="landing-scroll-progress" /></div>
        <div className="landing-wrap landing-nav">
          <Link className="landing-brand" to="/" aria-label="ResolveIT home"><Brand /></Link>
          <nav ref={navIndicator} aria-label="Product navigation" className="landing-links"><span className="cinematic-nav-indicator" aria-hidden="true"/>{[
            ["product-preview", "Product"], ["features", "Capabilities"], ["how-it-works", "How it works"], ["simulation", "Try demo"], ["teams", "For your team"], ["faq", "FAQ"], ["contact", "Contact"],
          ].map(([id,label]) => <a key={id} href={"#" + id} aria-current={activeSection === id ? "location" : undefined}>{label}</a>)}</nav>
          <div className="landing-actions"><ThemeToggle /><Link className="landing-signin" to={destination}>{action}<ArrowUpRight aria-hidden="true" /></Link>{!signedIn && <Link className="button primary landing-start" to="/register">Get started<ArrowRight aria-hidden="true" /></Link>}</div>
        </div>
      </header>
      <main ref={content} id="landing-main" tabIndex={-1}>
        <section className="landing-hero landing-wrap signature-hero" id="product">
          <div className="signature-hero-layout">
            <div className="landing-hero-copy" data-scroll-reveal="hero">
              <span className="landing-hero-badge"><span className="lp-live-dot" /> BUILT FOR MODERN IT SUPPORT</span>
              <h1><span>IT support.</span><em>Made simple.</em></h1>
              <p>A single place to report issues, coordinate support and get back to work. Built around the people who keep IT running.</p>
              <div className="landing-cta"><Link className="button primary" to={destination}>{signedIn ? "Open workspace" : "Access workspace"}<ArrowRight aria-hidden="true" /></Link><a className="button landing-secondary" href="#simulation">Try the demo<ArrowDown aria-hidden="true" /></a></div>
              <nav className="landing-quick-actions" aria-label="Quick workspace actions"><Link to={signedIn ? "/app/tickets/new" : "/register"}><Ticket aria-hidden="true"/>{signedIn ? "Submit a request" : "Create account"} <ArrowUpRight aria-hidden="true"/></Link><Link to={signedIn ? "/app/tickets" : "/login"}><Ticket aria-hidden="true"/> Track requests <ArrowUpRight aria-hidden="true"/></Link><Link to={signedIn ? "/app/knowledge" : "/login"}><BookOpen aria-hidden="true"/> Find answers <ArrowUpRight aria-hidden="true"/></Link></nav>
              <div className="landing-hero-tools">
                <a className="landing-project-link" href="#case-study">Explore the engineering <ArrowUpRight size={14} aria-hidden="true" /></a>
                <button className="landing-motion-toggle" type="button" aria-pressed={particleMotion === "on"} onClick={() => changeParticleMotion(particleMotion === "on" ? "system" : "on")}><Sparkles size={15} aria-hidden="true" />{particleMotion === "on" ? "Effects enabled" : "Enable interactive effects"}</button>
              </div>
            </div>
            <IncidentStory />
          </div>
          <nav className="landing-trust" aria-label="Explore ResolveIT capabilities"><a href="#features"><Ticket aria-hidden="true" /> End-to-end ticket management <ArrowUpRight aria-hidden="true"/></a><a href="#product-preview"><LayoutDashboard aria-hidden="true" /> Operational visibility <ArrowUpRight aria-hidden="true"/></a><a href="#teams"><ShieldCheck aria-hidden="true" /> Role-based access <ArrowUpRight aria-hidden="true"/></a></nav>
        </section>
        <section className="landing-wrap landing-section signature-product flagship-product">
          <div className="signature-section-intro">
            <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">01 / INSIDE THE WORKSPACE</span><h2>See the work. Not the noise.</h2></div>
            <p>Go beyond screenshots. Explore the dashboard, inspect a sample request and read troubleshooting guides — right here.</p>
          </div>
          <ProductPreview />
        </section>
        <section id="features" className="landing-section landing-wrap editorial-platform">
          <div className="editorial-section-intro" data-scroll-reveal=""><div className="landing-section-head"><span className="landing-kicker">02 / THE PLATFORM</span><h2>Everything in its right place.</h2></div><p>From the first request to the final resolution, give every piece of support work a clear home.</p></div>
          <div className="landing-feature-grid flagship-capabilities">{features.map(({ icon: Icon, title, text }, i) => <article className="landing-feature" data-scroll-reveal="card" key={title}><div className="landing-feature-copy"><div className="signature-feature-index"><div className="landing-icon"><Icon aria-hidden="true" /></div><span>0{i + 1} / {["SERVICE DESK","ANALYTICS","KNOWLEDGE","GOVERNANCE"][i]}</span></div><h3>{title}</h3><p>{text}</p></div><div className="signature-feature-stage"><CapabilityVisual index={i}/></div><Link className="feature-action" to={featureActions[i].href}>{featureActions[i].label}<ArrowRight size={16} aria-hidden="true"/></Link></article>)}</div>
          <p className="site-caption">Illustrative feature previews · Example records</p>
        </section>
        <LandingJourney />
        <PriorityLab />
        <section id="teams" className="landing-section landing-wrap editorial-teams">
          <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">05 / THE PEOPLE</span><h2>One workspace. Three perspectives.</h2><p>Keep everyone connected through the same support lifecycle.</p></div>
          <div className="editorial-role-panel"><div className="editorial-role-overview" data-scroll-reveal=""><div className="editorial-role-brand"><ShieldCheck size={23} aria-hidden="true"/><span>ONE CONNECTED SERVICE DESK</span></div><h3>Different responsibilities.<br/>Shared context.</h3><p>Requesters, technicians and administrators work within one support lifecycle, with actions appropriate to their role.</p><a href="#simulation">Explore role-based actions <ArrowRight size={16} aria-hidden="true"/></a></div><div className="landing-role-grid">{roles.map(({ icon: Icon, title, text }, i) => <article className="landing-role" data-scroll-reveal="card" key={title}><span className="landing-role-number">0{i + 1} / ROLE</span><Icon aria-hidden="true" /><h3>{title}</h3><p>{text}</p><ul className="landing-role-benefits">{[["Submit a support request", "Follow ticket progress", "Confirm resolution"], ["Claim and manage tickets", "Collaborate with internal notes", "Create troubleshooting guides"], ["Manage account access", "Organize ticket categories", "Review recorded audit events"]][i].map(benefit => <li key={benefit}><Check size={15} aria-hidden="true" />{benefit}</li>)}</ul></article>)}</div></div>
        </section>
        <section className="landing-section landing-wrap landing-confidence editorial-confidence">
          <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">06 / BUILT WITH INTENT</span><h2>Clarity at every level.</h2><p>Practical controls that make service operations easier to understand and accountable.</p></div>
          <div className="confidence-grid" data-scroll-reveal="">
            <div><LockKeyhole aria-hidden="true" /><strong>Role-based access</strong><span>Workspace actions follow your assigned role.</span></div>
            <div><Clock3 aria-hidden="true" /><strong>Traceable history</strong><span>Ticket events and administrative changes are recorded.</span></div>
            <div><BookOpen aria-hidden="true" /><strong>Shared knowledge</strong><span>Published guides make practical answers easier to find.</span></div>
          </div>
        </section>
        <LandingFAQ />
        <LandingCaseStudy />
        <ClientInquiry />
        <section className="landing-wrap landing-bottom" data-scroll-reveal="closing"><div><span className="landing-kicker"><CheckCheck aria-hidden="true"/> BUILT FOR IT SUPPORT</span><h2>Make support feel effortless.</h2><p>Report. Resolve. Restore. A focused workspace for the people who keep IT running.</p></div><div className="flagship-closing-actions"><Link className="button primary" to={signedIn ? destination : "/register"}>{signedIn ? "Open workspace" : "Create an account"}<ArrowRight aria-hidden="true" /></Link><a href="#simulation" className="flagship-closing-link">Try the demo first <ArrowUpRight size={15} aria-hidden="true"/></a></div></section>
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
              <a href="#simulation">Interactive simulation</a>
              <a href="#faq">Frequently asked questions</a>
              <a href="#case-study">Project case study</a>
              <a href="#contact">Project inquiries</a>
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
          <DeveloperProfiles />
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} ResolveIT. All rights reserved.</span>
            <span className="footer-tagline">Built for IT service operations</span>
            <label className="footer-motion">Interactive effects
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

// Anonymous session discovery does not change the landing props; avoid
// reconciling the full public page when undefined becomes null in App.
export default memo(Landing);
