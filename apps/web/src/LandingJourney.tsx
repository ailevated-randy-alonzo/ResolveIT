import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, ClipboardList, Headphones, ShieldCheck, Ticket } from "lucide-react";

const chapters = [
  { title: "Report the issue", role: "Requester", status: "Open", text: "Capture the symptoms, category, impact and urgency in one structured support request.", event: "Ticket submitted", detail: "VPN disconnects during work. The requester describes what happened and the business impact.", icon: Ticket },
  { title: "Assign responsibility", role: "Administrator", status: "Open · Assigned", text: "Route the request to a technician so ownership and next steps are clear.", event: "Technician assigned", detail: "Rowan Finch takes responsibility for the example ticket.", icon: ClipboardList },
  { title: "Restore service", role: "Technician", status: "Resolved", text: "Investigate, collaborate and record the resolution. Keep the requester informed through public replies.", event: "Resolution recorded", detail: "The technician verifies stable VPN connectivity and documents the fix.", icon: Headphones },
  { title: "Confirm and close", role: "Requester", status: "Closed", text: "Confirm the issue is resolved and retain the recorded history for future reference.", event: "Closure confirmed", detail: "The requester confirms access is restored. The example ticket is closed.", icon: CheckCircle2 },
] as const;

export function LandingJourney() {
  const root = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [scrollDriven, setScrollDriven] = useState(false);
  const scene = chapters[step];
  const SceneIcon = scene.icon;
  useEffect(() => {
    const section = root.current;
    const landing = section?.closest<HTMLElement>(".landing");
    if (!section || !landing) return;
    const wide = window.matchMedia("(min-width: 960px) and (min-height: 700px)");
    const cards = Array.from(section.querySelectorAll<HTMLElement>("[data-journey-chapter]"));
    let frame = 0;
    const enabled = () => wide.matches && landing.dataset.revealMotion === "on";
    const measure = () => {
      frame = 0;
      if (!enabled()) return;
      const headerBottom = landing.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      // Pick the chapter intersecting the center of the unobscured viewport.
      // Centering a chapter through native scrolling and the explicit stage
      // controls now uses the same reading position.
      const line = headerBottom + (window.innerHeight - headerBottom) * .5;
      const rect = section.getBoundingClientRect();
      if (rect.top > line || rect.bottom < headerBottom) return;
      const bounds = cards.map(card=>card.getBoundingClientRect());
      let index = 0;
      bounds.forEach((box,i)=>{if(box.top<=line) index=i;});
      setStep(index);
    };
    const schedule = () => { if (enabled() && !frame) frame = requestAnimationFrame(measure); };
    const configure = () => {
      setScrollDriven(enabled());
      if (!enabled() && frame) { cancelAnimationFrame(frame); frame=0; }
      schedule();
    };
    const observer = new MutationObserver(configure);
    observer.observe(landing,{attributes:true,attributeFilter:["data-reveal-motion"]});
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",configure);
    wide.addEventListener("change",configure);
    configure();
    return ()=>{
      if(frame)cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll",schedule);
      window.removeEventListener("resize",configure);
      wide.removeEventListener("change",configure);
    };
  },[]);
  function select(index:number, fromChapter = false) {
    setStep(index);
    if(scrollDriven) {
      const card=root.current?.querySelector<HTMLElement>(`[data-journey-chapter="${index}"]`);
      if(card) {
        const headerBottom = root.current?.closest(".landing")?.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
        const readingLine = headerBottom + (window.innerHeight - headerBottom) * .5;
        const box = card.getBoundingClientRect();
        window.scrollTo({top:window.scrollY + box.top + box.height / 2 - readingLine,behavior:"smooth"});
      }
    } else if(fromChapter) {
      root.current?.querySelector(".journey-visual")?.scrollIntoView({block:"nearest",behavior:"auto"});
    }
  }
  return <section ref={root} id="how-it-works" className="landing-section landing-wrap cinematic-journey" data-scroll-driven={scrollDriven}>
    <div className="landing-section-head" data-scroll-reveal=""><span className="landing-kicker">03 / THE WORKFLOW</span><h2>Follow a request. See the difference.</h2><p>Four connected stages, one clear history. Follow an illustrative incident from submission to closure.</p></div>
    <div className="journey-layout">
      <div className="journey-visual">
        <div className="journey-top"><span><ShieldCheck size={18} aria-hidden="true"/> RESOLUTION PATH</span><span>Sample incident</span></div><div className="journey-editorial-title"><div><span>INCIDENT LIFECYCLE</span><strong>{scene.title}</strong></div><span className="journey-index">0{step+1}<small>/ 04</small></span></div>
        <svg className="journey-path" viewBox="0 0 360 92" aria-hidden="true">
          <path d="M30 36H330" className="journey-track" fill="none" strokeWidth="3"/>
          <path d="M30 36H330" pathLength="1" className="journey-trace" style={{strokeDashoffset:1-step/3}} fill="none" strokeWidth="3"/>
          {chapters.map(({title,icon:Icon},index)=><g key={title} transform={`translate(${30+index*100},36)`} className="journey-node" data-reached={index<=step} data-active={index===step}><circle r="22"/><g transform="translate(-10,-10)"><Icon width={20} height={20}/></g><text y="40" textAnchor="middle">{["Report","Assign","Resolve","Close"][index]}</text></g>)}
        </svg>
        <div className="journey-record">
          <div className="journey-record-top"><code>RIT-000128</code><span data-stage={step}>{scene.status}</span></div>
          <h3>VPN connection issue</h3>
          <p key={step} className="journey-detail">{scene.detail}</p>
          <div key={step} className="journey-record-event"><SceneIcon size={20} aria-hidden="true"/><div><strong>{scene.event}</strong><span>{scene.role}</span></div></div>
        </div>
        <div className="journey-controls" role="group" aria-label="Resolution story stages">{chapters.map((item,index)=><button key={item.title} type="button" aria-label={index===2?"Resolve — Restore service":item.title} aria-pressed={index===step} onClick={()=>select(index)}><span>{String(index+1).padStart(2,"0")}</span><strong>{["Report","Assign","Resolve","Close"][index]}</strong></button>)}</div>
        <p className="journey-caption">{scrollDriven?"Scroll to follow the incident, or choose a stage.":"Choose a stage to follow the incident."} · No live records</p>
      </div>
      <div className="journey-chapters">{chapters.map(({title,role,text,icon:Icon},index)=><article className="journey-chapter" key={title} data-journey-chapter={index} data-active={index===step}>
        <div className="journey-chapter-icon"><Icon size={23} aria-hidden="true"/></div><div><span className="journey-step-label">0{index+1} / {role}</span><h3>{title}</h3><p>{text}</p><button type="button" onClick={()=>select(index,true)} aria-pressed={index===step}>Explore this stage <ArrowRight size={15} aria-hidden="true"/></button></div>
      </article>)}</div>
    </div>
    <a className="journey-next" href="#simulation">Try the complete workflow sandbox <ArrowRight size={17} aria-hidden="true"/></a>
  </section>;
}
