import { useState } from "react";
import { ArrowUpRight, BookOpen, Cloud, Github, Linkedin, RotateCcw, Search, Ticket, ChevronDown, CheckCircle2 } from "lucide-react";
import { levels, priority, priorityNames, type Level } from "../../../packages/shared/src/domain";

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
          <div className="lab-priority" data-priority={result} role="status"><strong>{result}</strong><span>{priorityNames[result]}</span></div>
          <table className="lab-matrix"><caption>ResolveIT priority matrix</caption><thead><tr><th scope="col">Impact / Urgency</th>{levels.map(level=><th scope="col" key={level}>{levelName(level)}</th>)}</tr></thead><tbody>{levels.map(row=><tr key={row}><th scope="row">{levelName(row)}</th>{levels.map(col=><td key={col} data-selected={row===impact&&col===urgency} aria-label={priority(row,col)+(row===impact&&col===urgency?", selected":"")}>{priority(row,col)}</td>)}</tr>)}</tbody></table>
          <div className="lab-result" role="status">{submitted ? <><CheckCircle2 size={20} aria-hidden="true"/><div><strong>Simulated ticket created</strong><p>{sample.subject} · {result} {priorityNames[result]} · Open. No real ticket was created.</p></div></> : <><Ticket size={20} aria-hidden="true"/><div><strong>Ready to simulate</strong><p>Adjust impact and urgency, then simulate submission to see the result.</p></div></>}</div>
        </div>
      </div>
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
  const [category,setCategory]=useState<(typeof categories)[number]>("All topics");
  const filtered=faq.filter(([topic,q,a])=>(category==="All topics"||topic===category)&&[q,a].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <section id="faq" className="landing-section landing-wrap landing-faq faq-expanded">
    <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">07 / HELP CENTER</span><h2>Answers, without the guesswork.</h2><p>Find practical information about tickets, permissions and using ResolveIT.</p>
      <div className="faq-tools"><label htmlFor="faq-search">Search frequently asked questions</label><div className="faq-search"><Search size={19} aria-hidden="true"/><input id="faq-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by keyword…" /></div><label htmlFor="faq-category">Topic</label><select id="faq-category" value={category} onChange={e=>setCategory(e.target.value as typeof category)}>{categories.map(c=><option key={c}>{c}</option>)}</select><div className="faq-count" role="status">{filtered.length} matching questions</div>{(query||category!=="All topics")&&<button type="button" onClick={()=>{setQuery("");setCategory("All topics");}}>Clear FAQ filters</button>}</div>
    </div>
    <div className="landing-faq-list" data-scroll-reveal="">
      {filtered.map(([topic,question,answer])=><details key={question}><summary><span><small>{topic}</small>{question}</span><ChevronDown aria-hidden="true"/></summary><p>{answer}</p></details>)}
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
    <div className="developer-links">{profiles.map(({label,detail,href,icon:Icon})=><a key={label} href={href} target="_blank" rel="noopener noreferrer"><Icon size={22} aria-hidden="true"/><span><strong>{label}</strong><small>{detail}</small></span><ArrowUpRight size={16} aria-hidden="true"/><span className="sr-only"> (opens in a new tab)</span></a>)}</div>
  </section>;
}
