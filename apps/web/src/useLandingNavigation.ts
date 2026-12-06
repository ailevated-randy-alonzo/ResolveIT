import { useEffect, useState, type RefObject } from "react";

const sections = ["product-preview", "features", "how-it-works", "simulation", "teams", "faq", "contact"];

/** Track the nearest section above the reading line; do not change scroll or focus. */
export function useLandingNavigation(root: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState("");
  useEffect(() => {
    const main = root.current;
    if (!main) return;
    let frame = 0;
    const header = main.closest(".landing")?.querySelector("header");
    const anchors = sections.map(id => ({ id, element: document.getElementById(id) }))
      .filter(({ element }) => element && main.contains(element));
    const update = () => {
      frame = 0;
      if (window.scrollY <= 0) {
        setActive("");
        return;
      }
      const line = (header?.getBoundingClientRect().bottom ?? 0) + Math.min(120, window.innerHeight * 0.16);
      let current = "";
      for (const {id, element} of anchors) {
        if (element && element.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : undefined;
    observer?.observe(main);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [root]);
  return active;
}
