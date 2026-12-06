import { useEffect, useState, type RefObject } from "react";

const sections = ["product-preview", "features", "how-it-works", "simulation", "teams", "faq", "contact"];

/** Track the nearest section above the reading line; do not change scroll or focus. */
export function useLandingNavigation(root: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState("");
  useEffect(() => {
    const main = root.current;
    if (!main) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const header = main.closest(".landing")?.querySelector("header");
      const line = (header?.getBoundingClientRect().bottom ?? 0) + Math.min(120, window.innerHeight * 0.16);
      let current = "";
      for (const id of sections) {
        const section = document.getElementById(id);
        if (section && main.contains(section) && section.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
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
