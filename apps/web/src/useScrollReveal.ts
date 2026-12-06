import { useLayoutEffect, type RefObject } from "react";

/** Keep content visible without JS support or when reduced motion is requested.
 * One observer avoids conflicting entry/reset callbacks. The observed boxes
 * remain stationary; CSS animates their contents when they enter the viewport.
 */
export function useScrollReveal(root: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return;
    const elements = Array.from(
      root.current.querySelectorAll<HTMLElement>("[data-scroll-reveal]"),
    );
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | undefined;

    function configure() {
      observer?.disconnect();
      for (const element of elements) delete element.dataset.revealState;
      if (motion.matches) return;

      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          const element = entry.target as HTMLElement;
          if (!entry.isIntersecting) {
            element.dataset.revealState = "waiting";
          } else if (entry.intersectionRatio >= 0.08 ||
            entry.intersectionRect.height >= 64) {
            element.dataset.revealState = "shown";
          }
        }
      }, { threshold: [0, 0.08, 0.16, 0.4] });

      for (const element of elements) {
        const rect = element.getBoundingClientRect();
        const visible = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
        element.dataset.revealState = visible >= Math.min(64, rect.height * 0.08)
          ? "shown" : "waiting";
        observer.observe(element);
      }
    }

    configure();
    motion.addEventListener("change", configure);
    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", configure);
      for (const element of elements) delete element.dataset.revealState;
    };
  }, [root]);
}
