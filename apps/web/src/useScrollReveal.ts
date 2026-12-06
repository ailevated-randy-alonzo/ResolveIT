import { useLayoutEffect, type RefObject } from "react";
import type { ParticleMotion } from "./LandingParticles";

/** Measure stationary layout boxes after scrolling; reveal when enough of a
 * section is inside the viewport, and re-arm only after it fully leaves. */
export function useScrollReveal(root: RefObject<HTMLElement | null>, mode: ParticleMotion = "system") {
  useLayoutEffect(() => {
    const main = root.current;
    const landing = main?.closest<HTMLElement>(".landing");
    if (!main || !landing) return;
    const elements = Array.from(main.querySelectorAll<HTMLElement>("[data-scroll-reveal]"));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const enabled = () => mode === "on" || (mode === "system" && !motion.matches);
    const measure = (initial = false) => {
      const top = landing.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      const bottom = window.innerHeight;
      const measurements = elements.map(element => ({ element, rect: element.getBoundingClientRect(), focused: element.matches(":focus-within") }));
      for (const {element, rect, focused} of measurements) {
        const visible = Math.max(0, Math.min(rect.bottom, bottom) - Math.max(rect.top, top));
        let state = element.dataset.revealState;
        if (focused) state = "shown";
        else if (rect.bottom <= 0 || rect.top >= bottom) state = "waiting";
        else if (initial || visible >= Math.min(100, rect.height * 0.23)) state = "shown";
        if (state && element.dataset.revealState !== state) element.dataset.revealState = state;
      }
    };
    const schedule = () => {
      if (!enabled() || frame) return;
      frame = requestAnimationFrame(() => { frame = 0; measure(); });
    };
    const configure = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      landing.dataset.revealMotion = enabled() ? "on" : "off";
      for (const element of elements) delete element.dataset.revealState;
      if (enabled()) measure(true);
    };
    configure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    main.addEventListener("focusin", schedule);
    motion.addEventListener("change", configure);
    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : undefined;
    resize?.observe(main);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      resize?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      main.removeEventListener("focusin", schedule);
      motion.removeEventListener("change", configure);
      delete landing.dataset.revealMotion;
      for (const element of elements) delete element.dataset.revealState;
    };
  }, [root, mode]);
}
