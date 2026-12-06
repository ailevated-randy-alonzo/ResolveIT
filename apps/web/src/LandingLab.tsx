import { useRef, useState } from "react";
import { ArrowUpRight, BookOpen, Cloud, Github, Linkedin, RotateCcw, Search, Ticket, ChevronDown, CheckCircle2, Copy } from "lucide-react";
import { levels, priority, priorityNames, transitions, statusNames, type Level, type Status, type Actor, type TicketAccess } from "../../../packages/shared/src/workflow";

const examples = [
  { name: "VPN interruption", subject: "VPN disconnects during work", impact: "MEDIUM", urgency: "HIGH", context: "A team cannot reliably access internal resources." },
  { name: "Account lockout", subject: "Unable to sign in", impact: "LOW", urgency: "HIGH", context: "One employee cannot access their account." },
  { name: "Network outage", subject: "Office network unavailable", impact: "HIGH", urgency: "HIGH", context: "Multiple teams cannot access essential services." },
  { name: "Software request", subject: "Install approved software", impact: "LOW", urgency: "LOW", context: "A non-urgent request for one employee." },
] as const;

function levelName(level: Level) { return level[0] + level.slice(1).toLowerCase(); }

export function PriorityLab() {
  const [scenario, setScenario] = useState(0);
  const [impact, setImpact] = useState<Level>(examples[0].impact);
  const [urgency, setUrgency] = useState<Level>(examples[0].urgency);
  const [submitted, setSubmitted] = useState(false);
  const result = priority(impact, urgency);
  const sample = examples[scenario];
  function choose(index: number) {
    setScenario(index); setImpact(examples[index].impact); setUrgency(examples[index].urgency); setSubmitted(false);
  }
  return <section id="simulation" className="landing-section landing-wrap">
    <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">04 / INTERACTIVE LAB</span><h2>Try a real support scenario.</h2><p>Explore how impact and urgency determine ticket priority. No account or live data required.</p></div>
    <div className="lab-frame" data-scroll-reveal="card">
      <div className="lab-toolbar"><strong><Ticket size={19} aria-hidden="true"/> Ticket priority simulator</strong><span>Sandbox · No records saved</span></div>
      <div className="lab-layout">
        <div className="lab-controls">
          <label htmlFor="lab-scenario">Example scenario</label>
          <select id="lab-scenario" value={scenario} onChange={e => choose(Number(e.target.value))}>{examples.map((e,i)=><option key={e.name} value={i}>{e.name}</option>)}</select>
          <div className="lab-context"><strong>{sample.subject}</strong><p>{sample.context}</p></div>
          <fieldset><legend>Impact</legend><p>How many people or services are affected?</p><div className="lab-levels">{levels.map(level=><button key={level} type="button" aria-pressed={impact===level} onClick={()=>{setImpact(level);setSubmitted(false);}}>{levelName(level)}</button>)}</div></fieldset>
          <fieldset><legend>Urgency</legend><p>How quickly does this issue need attention?</p><div className="lab-levels">{levels.map(level=><button key={level} type="button" aria-pressed={urgency===level} onClick={()=>{setUrgency(level);setSubmitted(false);}}>{levelName(level)}</button>)}</div></fieldset>
          <div className="lab-actions"><button type="button" className="primary" onClick={()=>setSubmitted(true)}>Simulate submission</button><button type="button" onClick={()=>choose(0)}><RotateCcw size={15} aria-hidden="true"/> Reset</button></div>
        </div>
        <div className="lab-output">
          <span className="lab-label">CALCULATED PRIORITY</span>
          <div className="lab-priority" data-priority={result} role="status"><strong key={result}>{result}</strong><span>{priorityNames[result]}</span></div>
          <table className="lab-matrix"><caption>ResolveIT priority matrix</caption><thead><tr><th scope="col">Impact / Urgency</th>{levels.map(level=><th scope="col" key={level}>{levelName(level)}</th>)}</tr></thead><tbody>{levels.map(row=><tr key={row}><th scope="row">{levelName(row)}</th>{levels.map(col=><td key={col} data-selected={row===impact&&col===urgency} aria-label={priority(row,col)+(row===impact&&col===urgency?", selected":"")}>{priority(row,col)}</td>)}</tr>)}</tbody></table>
          <div className="lab-result" data-submitted={submitted} role="status">{submitted ? <><CheckCircle2 size={20} aria-hidden="true"/><div><strong>Simulated ticket created</strong><p>{sample.subject} · {result} {priorityNames[result]} · Open. No real ticket was created.</p></div></> : <><Ticket size={20} aria-hidden="true"/><div><strong>Ready to simulate</strong><p>Adjust impact and urgency, then simulate submission to see the result.</p></div></>}</div>
        </div>
      </div>
      {submitted && <WorkflowSandbox subject={sample.subject} key={scenario + ":" + impact + ":" + urgency} />}
    </div>
  </section>;
}

const demoActors: Actor[] = [
  { id: "demo-requester", role: "REQUESTER" },
  { id: "demo-technician", role: "TECHNICIAN" },
  { id: "demo-admin", role: "ADMIN" },
];
const actorLabels = ["Requester", "Technician", "Administrator"];
const initialAccess: TicketAccess = { requesterId: "demo-requester", assigneeId: null, status: "OPEN", archivedAt: null };

function WorkflowSandbox({ subject }: { subject: string }) {
  const [actorIndex, setActorIndex] = useState(2);
  const [ticket, setTicket] = useState<TicketAccess>(initialAccess);
  const [events, setEvents] = useState(["Requester submitted the example ticket"]);
  const actor = demoActors[actorIndex];
  const allowed = transitions(actor, ticket);
  const canAssign = actor.role === "ADMIN" && ticket.status === "OPEN" && !ticket.assigneeId;
  function assign() {
    if (!canAssign) return;
    setTicket(current => ({ ...current, assigneeId: demoActors[1].id }));
    setEvents(current => [...current, "Administrator assigned the technician"]);
  }
  function advance(next: Status) {
    if (!allowed.includes(next)) return;
    setTicket(current => ({ ...current, status: next }));
    setEvents(current => [...current, actorLabels[actorIndex] + " changed status to " + statusNames[next]]);
  }
  return <section className="workflow-sandbox" aria-label="Guided workflow simulator">
    <div className="workflow-head"><div><span className="landing-kicker">NEXT / WORKFLOW SANDBOX</span><h3>Take the ticket through resolution.</h3><p>Switch roles to discover which actions are permitted by ResolveIT's existing workflow rules.</p></div><button type="button" onClick={()=>{setTicket(initialAccess);setActorIndex(2);setEvents(["Requester submitted the example ticket"]);}}><RotateCcw size={15} aria-hidden="true"/> Restart workflow</button></div>
    <div className="workflow-grid">
      <div className="workflow-controls">
        <fieldset><legend>Act as</legend><div className="workflow-roles">{actorLabels.map((label,index)=><button type="button" key={label} aria-pressed={actorIndex===index} onClick={()=>setActorIndex(index)}>{label}</button>)}</div></fieldset>
        <div className="workflow-ticket"><strong>{subject}</strong><div><span>Current status</span><strong key={ticket.status} role="status" className="workflow-status" data-status={ticket.status}>{statusNames[ticket.status]}</strong></div><div><span>Assignee</span><strong>{ticket.assigneeId ? "Demo technician" : "Unassigned"}</strong></div></div>
        <div className="workflow-actions">{canAssign && <button type="button" className="primary" onClick={assign}>Assign technician</button>}{allowed.map(next=><button type="button" key={next} className={next==="IN_PROGRESS"||next==="RESOLVED"||next==="CLOSED"?"primary":""} onClick={()=>advance(next)}>{next==="IN_PROGRESS"?(ticket.status==="RESOLVED"?"Reopen ticket":ticket.status==="PENDING"?"Resume work":"Start work"):next==="PENDING"?"Mark pending":next==="RESOLVED"?"Mark resolved":"Close ticket"}</button>)}{!canAssign && !allowed.length && <p>{ticket.status==="CLOSED"?"This ticket is closed. Restart to explore another path.":!ticket.assigneeId?"Assign the ticket as administrator before starting work.":"No status transitions are permitted for this role at this stage. Try switching roles."}</p>}</div>
      </div>
      <div className="workflow-history"><h4>Activity history</h4><ol aria-live="polite">{events.map((event,index)=><li key={index}><span>{String(index+1).padStart(2,"0")}</span><div>{event}</div></li>)}</ol><p>Illustrative activity only. No API requests or database writes.</p></div>
    </div>
  </section>;
}

const faq = [
  ["Getting started","What is ResolveIT?","ResolveIT is an IT service desk for submitting, tracking, assigning and resolving support requests, with a searchable knowledge base and role-based workspaces."],
  ["Getting started","Who can use the workspace?","Requesters submit and track requests. Technicians manage support work within their permissions. Administrators manage accounts, categories and audit history."],
  ["Getting started","Do I need an account?","You can explore the public demos without signing in. Access to real tickets, account settings and workspace records requires authentication."],
  ["Getting started","Can I try the product without creating records?","Yes. The incident story, workspace preview and priority simulator use illustrative data and do not create or modify live records."],
  ["Tickets","Can I track the status of my request?","Yes. Open your ticket to view its current status, public conversation and relevant recorded updates."],
  ["Tickets","What information should I include in a ticket?","Describe the issue, include relevant symptoms and steps already tried, select a category, and indicate the impact and urgency. Avoid sharing passwords or other sensitive credentials."],
  ["Tickets","How is ticket priority determined?","ResolveIT combines impact and urgency using a four-level priority matrix, from P1 Critical to P4 Low. Try the interactive simulator to see the result."],
  ["Tickets","What happens after a ticket is submitted?","A new request begins as Open. Authorized staff can assign it, work on it, mark it Pending or Resolved as appropriate, and close it through the supported workflow."],
  ["Tickets","Can I reopen a resolved ticket?","A resolved ticket may be moved back to In progress by an authorized actor, subject to its assignment and workflow rules. Closed tickets have no forward transitions."],
  ["Knowledge","What is the Knowledge Base?","It is a collection of published troubleshooting guides that authorized users can browse and search by relevant terms and categories."],
  ["Knowledge","Who can publish knowledge articles?","Authorized support staff can manage knowledge articles within the application's role and authorship rules. Requesters can read published guides."],
  ["Access & security","Can I see every ticket?","Access is role-dependent. Requesters can see their own non-archived requests. Technicians have access according to assignment and ownership rules; administrators have broader access."],
  ["Access & security","Are internal notes visible to requesters?","Internal notes are restricted to authorized support staff. Public replies are the appropriate place for requester-facing communication."],
  ["Access & security","Can I change my password?","Yes. Account settings provide a password change form that requires the current password. Email and assigned role are read-only there."],
  ["Access & security","What does the audit log record?","It records supported administrative changes, including the action, actor, affected record and time. Access is restricted to administrators."],
  ["Experience","Does ResolveIT work on mobile?","The interface is designed to adapt to smaller screens, including ticket forms, navigation and the public product preview."],
  ["Experience","Can I change the theme or disable effects?","Yes. Use the theme switch in the header and the interactive effects preference in the footer to control appearance and decorative motion."],
  ["Experience","Is the public preview connected to live data?","No. Public examples are illustrative. Sign in to view authorized operational records."],
] as const;
const categories = ["All topics","Getting started","Tickets","Knowledge","Access & security","Experience"] as const;

export function LandingFAQ() {
  const [query,setQuery]=useState("");
  const [showAll,setShowAll]=useState(false);
  const [category,setCategory]=useState<(typeof categories)[number]>("All topics");
  const filtered=faq.filter(([topic,q,a])=>(category==="All topics"||topic===category)&&[q,a].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  const limited = !showAll && !query.trim() && category === "All topics";
  const shown = limited ? filtered.slice(0,6) : filtered;
  return <section id="faq" className="landing-section landing-wrap landing-faq faq-expanded">
    <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">07 / HELP CENTER</span><h2>Answers, without the guesswork.</h2><p>Find practical information about tickets, permissions and using ResolveIT.</p>
      <div className="faq-tools"><label htmlFor="faq-search">Search frequently asked questions</label><div className="faq-search"><Search size={19} aria-hidden="true"/><input id="faq-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by keyword…" /></div><label htmlFor="faq-category">Topic</label><select id="faq-category" value={category} onChange={e=>setCategory(e.target.value as typeof category)}>{categories.map(c=><option key={c}>{c}</option>)}</select><div className="faq-count" role="status">{shown.length} of {filtered.length} matching questions</div>{(query||category!=="All topics")&&<button type="button" onClick={()=>{setQuery("");setCategory("All topics");}}>Clear FAQ filters</button>}</div>
    </div>
    <div className="landing-faq-list" data-scroll-reveal="">
      {shown.map(([topic,question,answer])=><details key={question}><summary><span><small>{topic}</small>{question}</span><ChevronDown aria-hidden="true"/></summary><p>{answer}</p></details>)}
      {!query.trim() && category === "All topics" && filtered.length > 6 && <button type="button" className="faq-show-all" aria-expanded={showAll} onClick={()=>setShowAll(value=>!value)}>{showAll ? "Show fewer questions" : "View all " + filtered.length + " questions"}<ChevronDown size={17} aria-hidden="true"/></button>}
      {!filtered.length&&<div className="faq-empty"><BookOpen size={24} aria-hidden="true"/><strong>No matching questions</strong><p>Try another keyword or clear the filters.</p></div>}
    </div>
  </section>;
}

const profiles = [
  { label:"LinkedIn", detail:"Professional profile", href:"https://www.linkedin.com/in/randy-m-alonzo/", icon:Linkedin },
  { label:"GitHub", detail:"Projects & code", href:"https://github.com/ailevated-randy-alonzo", icon:Github },
  { label:"AWS Builder Center", detail:"Cloud & technical articles", href:"https://builder.aws.com/community/@ranbyruz", icon:Cloud },
];
export function DeveloperProfiles() {
  return <section className="developer-footer" aria-label="Developer profiles">
    <div><span className="landing-kicker">BUILT &amp; DESIGNED BY</span><strong>Randy M. Alonzo</strong><p>Connect with the developer behind ResolveIT.</p></div>
    <div className="developer-links">{profiles.map(({label,detail,href,icon:Icon})=><a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label + " " + detail + " (opens in a new tab)"}><Icon size={22} aria-hidden="true"/><span><strong>{label}</strong><small>{detail}</small></span><ArrowUpRight size={16} aria-hidden="true"/></a>)}</div>
  </section>;
}


/** Direct client inquiries use the developer's supplied public profile.
 * This is a contact route, not a form that pretends to submit a message. */
export function ClientInquiry() {
  const [topic, setTopic] = useState("Custom web application");
  const [goal, setGoal] = useState("");
  const [audience, setAudience] = useState("");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">("idle");
  const preview = useRef<HTMLTextAreaElement>(null);
  const brief = [
    "Hi Randy, I explored ResolveIT and would like to discuss a project.",
    "",
    "Project type: " + topic,
    "Goal: " + (goal.trim() || "[Describe the workflow or problem]"),
    "Intended users: " + (audience.trim() || "[Who will use the solution?]"),
    "",
    "Could we discuss the scope and next steps?"
  ].join("\n");
  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief);
      setCopyState("copied");
    } catch {
      preview.current?.focus();
      preview.current?.select();
      setCopyState("manual");
    }
  }
  return <section id="contact" className="landing-section landing-wrap client-section">
    <div className="client-frame" data-scroll-reveal="card">
      <div className="client-copy">
        <span className="landing-kicker">08 / WORK WITH THE DEVELOPER</span>
        <h2>Have a project in mind?</h2>
        <p>Need a tailored internal tool, a clearer support workflow or a web application? Explore the implementation, then tell me what you want to build. We can discuss the scope and the right technical approach.</p>
        <div className="client-actions">
          <a className="button primary" href="https://www.linkedin.com/in/randy-m-alonzo/" target="_blank" rel="noopener noreferrer"><Linkedin size={18} aria-hidden="true"/> Connect on LinkedIn <ArrowUpRight size={16} aria-hidden="true"/></a>
          <a className="button client-secondary" href="https://github.com/ailevated-randy-alonzo" target="_blank" rel="noopener noreferrer"><Github size={18} aria-hidden="true"/> View my projects <ArrowUpRight size={16} aria-hidden="true"/></a>
        </div>
        <span className="client-note">Connect directly on LinkedIn, or prepare a short project brief below. No automatic message is sent.</span>
      </div>
      <div className="client-profile">
        <div className="client-identity"><span className="client-avatar" aria-hidden="true">RA</span><div><strong>Randy M. Alonzo</strong><span>Developer of ResolveIT</span></div></div>
        <div className="client-divider"/>
        <span className="client-label">Topics we can discuss</span>
        <ul><li><CheckCircle2 size={18} aria-hidden="true"/> Custom web applications</li><li><CheckCircle2 size={18} aria-hidden="true"/> IT service desk workflows</li><li><CheckCircle2 size={18} aria-hidden="true"/> Product UI and user experience</li></ul>
        <a href="#case-study" className="client-demo-link">Read the project case study <ArrowUpRight size={15} aria-hidden="true"/></a><a href="https://builder.aws.com/community/@ranbyruz" className="client-demo-link" target="_blank" rel="noopener noreferrer"><Cloud size={16} aria-hidden="true"/> AWS Builder Center <ArrowUpRight size={15} aria-hidden="true"/></a>
      </div>
    </div>
    <details className="brief-builder">
      <summary><span><strong>Prepare your project brief</strong><small>Optional · Copy a ready-to-send LinkedIn message</small></span><ChevronDown size={19} aria-hidden="true"/></summary>
      <div className="brief-layout">
        <div className="brief-fields">
          <label htmlFor="brief-topic">Project type</label>
          <select id="brief-topic" value={topic} onChange={e=>{setTopic(e.target.value);setCopyState("idle");}}>
            {["Custom web application","IT service desk workflow","UI/UX redesign","Internal business tool","Other project"].map(option=><option key={option}>{option}</option>)}
          </select>
          <label htmlFor="brief-goal">What would you like to improve?</label>
          <textarea id="brief-goal" rows={3} maxLength={500} value={goal} placeholder="Describe the problem or desired outcome" onChange={e=>{setGoal(e.target.value);setCopyState("idle");}}/>
          <label htmlFor="brief-audience">Who will use it?</label>
          <input id="brief-audience" maxLength={160} value={audience} placeholder="e.g. An internal IT support team" onChange={e=>{setAudience(e.target.value);setCopyState("idle");}}/>
          <p className="brief-privacy">Draft stays in this page's memory until reload. Avoid credentials, personal records and confidential business details.</p>
        </div>
        <div className="brief-preview">
          <label htmlFor="brief-message">Message preview</label>
          <textarea id="brief-message" ref={preview} rows={8} readOnly value={brief}/>
          <div className="brief-actions"><button type="button" className="primary" onClick={()=>void copyBrief()}><Copy size={16} aria-hidden="true"/> Copy project brief</button><a className="button client-secondary" href="https://www.linkedin.com/in/randy-m-alonzo/" target="_blank" rel="noopener noreferrer">Open LinkedIn <ArrowUpRight size={15} aria-hidden="true"/></a></div>
          <p role="status" className="brief-feedback">{copyState==="copied"?"Copied. Paste the brief into your LinkedIn message.":copyState==="manual"?"The draft is selected. Use your device's copy command, then paste it into LinkedIn.":"Nothing is sent until you send your own message on LinkedIn."}</p>
        </div>
      </div>
    </details>
  </section>;
}
