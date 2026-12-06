import { useLayoutEffect, useRef } from "react";

/** A direct, frame-coalesced reading indicator, independent of CSS scroll
 * timelines and reduced-motion settings. No scroll-driven React renders.
 */
export function useScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = bar.current;
    if (!element) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const scroller = document.scrollingElement ?? document.documentElement;
      const range = scroller.scrollHeight - scroller.clientHeight;
      const ratio = range > 0
        ? Math.min(1, Math.max(0, scroller.scrollTop / range))
        : 0;
      element.style.transform = `scaleX(${ratio})`;
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pageshow", schedule);
    const observer = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(schedule)
      : undefined;
    observer?.observe(document.body);
    observer?.observe(document.documentElement);
    update();

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pageshow", schedule);
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return bar;
}
