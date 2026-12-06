import { useEffect, useRef, useState } from "react";

/** Animate illustrative values once when visible. Accessible text is always final. */
export function MotionMetric({value}:{value:number}) {
  const ref=useRef<HTMLElement>(null);
  const [display,setDisplay]=useState(value);
  useEffect(()=>{
    const el=ref.current;
    const landing=el?.closest<HTMLElement>(".landing");
    if(!el||!landing||typeof IntersectionObserver==="undefined")return;
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0, completed=false, visible=false;
    const canAnimate=()=>landing.dataset.revealMotion==="on"&&!reduce.matches;
    const finish=()=>{if(frame)cancelAnimationFrame(frame);frame=0;setDisplay(value);};
    const start=()=>{
      if(completed||!visible)return;
      if(!canAnimate()){finish();return;}
      completed=true;
      let startTime:number|undefined;
      const tick=(time:number)=>{
        if(!canAnimate()){finish();return;}
        if(startTime===undefined)startTime=time;
        const progress=Math.min(1,(time-startTime)/450);
        setDisplay(Math.round(value*(1-Math.pow(1-progress,3))));
        frame=progress<1?requestAnimationFrame(tick):0;
      };
      frame=requestAnimationFrame(tick);
    };
    const observer=new IntersectionObserver(entries=>{
      visible=entries[0]?.isIntersecting??false;
      if(visible)start();
      else if(frame)finish();
    },{threshold:.35});
    const preference=new MutationObserver(()=>{if(!canAnimate())finish();else start();});
    observer.observe(el);
    preference.observe(landing,{attributes:true,attributeFilter:["data-reveal-motion"]});
    reduce.addEventListener("change",finish);
    return()=>{if(frame)cancelAnimationFrame(frame);observer.disconnect();preference.disconnect();reduce.removeEventListener("change",finish);};
  },[value]);
  return <b ref={ref}><span className="metric-a11y">{value}</span><span className="metric-visual" aria-hidden="true">{display}</span></b>;
}

/** One indicator follows the active navigation link without changing focus. */
export function useNavigationIndicator(active:string) {
  const ref=useRef<HTMLElement>(null);
  useEffect(()=>{
    const nav=ref.current;
    if(!nav)return;
    let frame=0;
    const measure=()=>{
      frame=0;
      const link=nav.querySelector<HTMLElement>('a[aria-current="location"]');
      if(!link){nav.dataset.indicator="off";return;}
      nav.style.setProperty("--nav-indicator-x",link.offsetLeft+"px");
      nav.style.setProperty("--nav-indicator-width",link.offsetWidth+"px");
      nav.dataset.indicator="on";
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
    measure();
    const resize=typeof ResizeObserver!=="undefined"?new ResizeObserver(schedule):undefined;
    resize?.observe(nav);
    nav.querySelectorAll("a").forEach(link=>resize?.observe(link));
    window.addEventListener("resize",schedule);
    return()=>{if(frame)cancelAnimationFrame(frame);resize?.disconnect();window.removeEventListener("resize",schedule);};
  },[active]);
  return ref;
}
