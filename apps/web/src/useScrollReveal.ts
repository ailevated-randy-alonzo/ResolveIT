import { useEffect, type RefObject } from "react";

/**
 * Observe the stable layout box, not its animated children. Reset only after
 * the box leaves the viewport so entering from either direction can replay.
 * Without IntersectionObserver, content retains its normal visible state.
 */
export function useScrollReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return;
    const elements = Array.from(
      root.current.querySelectorAll<HTMLElement>("[data-scroll-reveal]"),
    );
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        (entry.target as HTMLElement).dataset.revealState =
          entry.isIntersecting ? "shown" : "waiting";
      }
    }, { threshold: 0 });

    for (const element of elements) {
      const rect = element.getBoundingClientRect();
      // Already-visible content is never hidden on mount.
      element.dataset.revealState =
        rect.bottom <= 0 || rect.top >= window.innerHeight ? "waiting" : "shown";
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
      for (const element of elements) delete element.dataset.revealState;
    };
  }, [root]);
}
