import { useLayoutEffect, type RefObject } from "react";

/**
 * Reveal only once a box enters the inner viewport, and re-arm only after
 * it completely leaves the actual viewport. This keeps the animation visible
 * to a reader instead of spending most of its duration below the screen.
 */
export function useScrollReveal(root: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return;
    const elements = Array.from(
      root.current.querySelectorAll<HTMLElement>("[data-scroll-reveal]"),
    );

    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).dataset.revealState = "shown";
        }
      }
    }, { rootMargin: "-8% 0px -12% 0px", threshold: 0 });

    const reset = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          (entry.target as HTMLElement).dataset.revealState = "waiting";
        }
      }
    }, { threshold: 0 });

    for (const element of elements) {
      const rect = element.getBoundingClientRect();
      // Initially visible sections enter immediately. Other sections wait
      // until they reach the inner viewport from either scroll direction.
      element.dataset.revealState =
        rect.bottom > 0 && rect.top < window.innerHeight ? "shown" : "waiting";
      reveal.observe(element);
      reset.observe(element);
    }

    return () => {
      reveal.disconnect();
      reset.disconnect();
      for (const element of elements) delete element.dataset.revealState;
    };
  }, [root]);
}
