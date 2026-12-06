import { ArrowUpRight, ArrowRight, Code2, Database, Globe, ShieldCheck, Layers3 } from "lucide-react";

const architecture = [
  { title: "Interface", stack: "React · TypeScript", note: "Role-specific workspaces and accessible, responsive controls.", icon: Globe },
  { title: "Application", stack: "Node.js · Express", note: "Same-origin REST API, sessions and server-side authorization.", icon: Code2 },
  { title: "Persistence", stack: "Prisma · PostgreSQL", note: "Relational records, migrations and persistent ticket history.", icon: Database },
] as const;
const decisions = [
  ["01","A structured workflow","Replace scattered requests with a ticket lifecycle, assignment, priority and recorded updates."],
  ["02","Permissions at the server","Enforce role and ownership rules in the API rather than relying on hidden interface controls."],
  ["03","Shared domain logic","Use TypeScript and Zod validation across the application. The public sandbox demonstrates shared priority and transition rules."],
] as const;

export function LandingCaseStudy() {
  return <section id="case-study" className="landing-section landing-wrap project-case-study" aria-labelledby="case-study-title">
    <div className="editorial-section-intro" data-scroll-reveal="">
      <div className="landing-section-head"><span className="landing-kicker">PROJECT CASE STUDY / ENGINEERING</span><h2 id="case-study-title">Built to solve a real workflow.</h2></div>
      <p>ResolveIT began as a web development project informed by IT service desk operations. Its implementation brings user experience, application logic and persistent data together.</p>
    </div>
    <div className="case-study-layout">
      <div className="case-decisions" data-scroll-reveal="card">
        <span className="landing-kicker">DESIGN DECISIONS</span>
        {decisions.map(([number,title,note])=><article key={number}><span>{number}</span><div><h3>{title}</h3><p>{note}</p></div></article>)}
        <a href="#simulation" className="case-inline-link">Explore the working simulation <ArrowRight size={16} aria-hidden="true"/></a>
      </div>
      <div className="case-architecture" data-scroll-reveal="card">
        <div className="case-arch-head"><Layers3 size={21} aria-hidden="true"/><div><strong>Application architecture</strong><span>Simplified implementation overview</span></div></div>
        <ol aria-label="Application architecture">{architecture.map(({title,stack,note,icon:Icon})=><li key={title}><Icon size={23} aria-hidden="true"/><div><strong>{title}</strong><span>{stack}</span><p>{note}</p></div></li>)}</ol>
        <div className="case-arch-footer"><ShieldCheck size={18} aria-hidden="true"/> Shared validation and domain policies</div>
      </div>
    </div>
    <div className="case-evidence">
      <div><span className="landing-kicker">VERSION-CONTROLLED EVIDENCE</span><strong>Inspect the actual implementation.</strong><p>Source code, architecture notes and documented test tooling are available in the repository.</p></div>
      <div className="case-evidence-actions"><a className="button client-secondary" href="https://github.com/ailevated-randy-alonzo/ResolveIT" target="_blank" rel="noopener noreferrer">View source repository <ArrowUpRight size={16} aria-hidden="true"/></a><a className="button primary" href="#contact">Discuss your project <ArrowRight size={16} aria-hidden="true"/></a></div>
    </div>
  </section>;
}
