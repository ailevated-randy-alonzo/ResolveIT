import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useScrollReveal } from "./useScrollReveal";
import { useScrollProgress } from "./useScrollProgress";
import LandingParticles, { type ParticleMotion } from "./LandingParticles";
import {
  ArrowRight, ArrowUpRight, BookOpen, CheckCheck, ClipboardList,
  Headphones, LayoutDashboard, ShieldCheck, Ticket, Users, Activity, ArrowDown, ArrowUp,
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

function ProductPreview() {
  return (
    <figure id="product-preview" className="landing-preview" data-scroll-reveal="preview">
      <div className="lp-window" aria-hidden="true">
        <div className="lp-window-top">
          <div className="lp-window-dots"><i /><i /><i /></div>
          <span>ResolveIT / Workspace</span>
          <span className="lp-example">Example</span>
        </div>
        <div className="lp-console">
          <aside className="lp-console-nav">
            <Brand />
            <span>WORKSPACE</span>
            <div className="lp-nav-active"><LayoutDashboard /> Overview</div>
            <div><Ticket /> All tickets</div>
            <div><BookOpen /> Knowledge base</div>
            <span>ADMINISTRATION</span>
            <div><Users /> Users</div>
            <div><ClipboardList /> Audit log</div>
          </aside>
          <div className="lp-console-main">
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
          </div>
        </div>
      </div>
      <figcaption>Illustrative workspace preview · Sample data, not live metrics</figcaption>
    </figure>
  );
}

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
          <nav aria-label="Product navigation" className="landing-links"><a href="#product">Product</a><a href="#features">Capabilities</a><a href="#teams">For your team</a></nav>
          <div className="landing-actions"><ThemeToggle /><Link className="landing-signin" to={destination}>{action}<ArrowUpRight aria-hidden="true" /></Link>{!signedIn && <Link className="button primary landing-start" to="/register">Get started<ArrowRight aria-hidden="true" /></Link>}</div>
        </div>
      </header>
      <main ref={content} id="landing-main" tabIndex={-1}>
        <section className="landing-hero landing-wrap" id="product">
          <div className="landing-hero-copy" data-scroll-reveal="hero">
            <span className="landing-kicker"><span /> THE IT SERVICE OPERATIONS WORKSPACE</span>
            <h1>Resolve issues.<br/><em>Move work forward.</em></h1>
            <p>Bring tickets, people and knowledge into one focused workspace. From the first request to the final resolution, give IT support a clearer way to work.</p>
            <div className="landing-cta"><Link className="button primary" to={destination}>{signedIn ? "Open workspace" : "Access workspace"}<ArrowRight aria-hidden="true" /></Link><a className="button landing-secondary" href="#features">Explore the platform<ArrowUpRight aria-hidden="true" /></a></div>
          </div>
          <a className="landing-scroll-cue" href="#product-preview"><ArrowDown size={15} aria-hidden="true" /> Explore the workspace</a>
          <ProductPreview />
          <div className="landing-trust" data-scroll-reveal="" role="group" aria-label="Platform capabilities"><span><Ticket aria-hidden="true" /> End-to-end ticket management</span><span><LayoutDashboard aria-hidden="true" /> Operational visibility</span><span><ShieldCheck aria-hidden="true" /> Role-based access</span></div>
        </section>
        <section id="features" className="landing-section landing-wrap">
          <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">01 / THE PLATFORM</span><h2>Everything your service desk needs.<br/>Nothing in its way.</h2><p>Purpose-built tools for the everyday work of IT support.</p></div>
          <div className="landing-feature-grid">{features.map(({ icon: Icon, title, text }, i) => <article className="landing-feature" data-scroll-reveal="card" key={title}><div className="landing-feature-copy"><div className="landing-icon"><Icon aria-hidden="true" /></div><h3>{title}</h3><p>{text}</p></div><CapabilityVisual index={i}/></article>)}</div>
          <p className="site-caption">Illustrative feature previews · Example records</p>
        </section>
        <section id="teams" className="landing-section landing-wrap">
          <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">02 / THE PEOPLE</span><h2>One workspace.<br/>Three perspectives.</h2><p>Keep everyone connected through the same support lifecycle.</p></div>
          <div className="landing-role-grid">{roles.map(({ icon: Icon, title, text }, i) => <article className="landing-role" data-scroll-reveal="card" key={title}><span className="landing-role-number">0{i + 1} / ROLE</span><Icon aria-hidden="true" /><h3>{title}</h3><p>{text}</p></article>)}</div>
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
                setParticleMotion(mode);
                try { localStorage.setItem("resolveit.particle-motion", mode); } catch { /* preference applies for this visit */ }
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
