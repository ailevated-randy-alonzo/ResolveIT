import { useEffect, useRef } from "react";

/** Smooth the visual progress without smoothing or hijacking actual scrolling. */
export function useScrollProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = bar.current;
    if (!element) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lastTime = 0;

    const readProgress = () => {
      // At the top the answer is already known; do not force a full
      // document layout merely to calculate an initial zero.
      if (window.scrollY <= 0) return 0;
      const scroller = document.scrollingElement ?? document.documentElement;
      const range = scroller.scrollHeight - scroller.clientHeight;
      return range > 0
        ? Math.min(1, Math.max(0, scroller.scrollTop / range))
        : 0;
    };
    let displayed = 0;
    let target = 0;
    let dirty = true;
    const paint = () => {
      element.style.transform = `scaleX(${displayed})`;
    };
    const tick = (time: number) => {
      frame = 0;
      if (dirty) {
        dirty = false;
        target = readProgress();
      }
      const elapsed = lastTime ? Math.min(64, time - lastTime) : 16.7;
      lastTime = time;
      displayed += (target - displayed) * (1 - Math.exp(-elapsed / 58));
      if (motion.matches || Math.abs(target - displayed) < 0.0005) {
        displayed = target;
        lastTime = 0;
      } else {
        frame = window.requestAnimationFrame(tick);
      }
      paint();
    };
    const schedule = () => {
      dirty = true;
      if (!frame) {
        lastTime = 0;
        frame = window.requestAnimationFrame(tick);
      }
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pageshow", schedule);
    motion.addEventListener("change", schedule);
    const observer = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(schedule)
      : undefined;
    observer?.observe(document.body);
    schedule();

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pageshow", schedule);
      motion.removeEventListener("change", schedule);
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return bar;
}
