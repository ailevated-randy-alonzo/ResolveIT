import { useEffect, useRef } from "react";

type Particle = {
  x: number; y: number;
  radius: number; phase: number; speed: number;
  offsetX: number; offsetY: number; alpha: number;
};

/** Lightweight, viewport-sized ambient canvas. Particles have stable homes,
 * gently drift and lean toward nearby pointers; they never cover controls.
 */
export default function LandingParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const pointer = { x: 0, y: 0, active: false, influence: 0 };
    let width = 1, height = 1, frame = 0, previous = 0;
    let clock = 0;
    let particles: Particle[] = [];
    let dark = document.documentElement.dataset.theme !== "light";

    const resize = () => {
      const oldWidth = width, oldHeight = height;
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      if (motion.matches) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      const count = Math.min(96, Math.max(width < 700 ? 23 : 45,
        Math.round(width * height / (width < 700 ? 21000 : 14500))));
      for (const p of particles) {
        p.x *= width / oldWidth;
        p.y *= height / oldHeight;
      }
      if (particles.length > count) particles.length = count;
      while (particles.length < count) {
        particles.push({
          x: Math.random() * width, y: Math.random() * height,
          radius: 0.8 + Math.random() * 1.25,
          phase: Math.random() * Math.PI * 2,
          speed: 0.25 + Math.random() * 0.3,
          offsetX: 0, offsetY: 0, alpha: 0.26 + Math.random() * 0.28,
        });
      }
    };

    const move = (event: PointerEvent) => {
      if (!finePointer.matches || event.pointerType === "touch") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    };
    const leave = () => { pointer.active = false; };

    const draw = (time: number) => {
      frame = 0;
      if (motion.matches || document.hidden) return;
      const dt = previous ? Math.min(0.04, (time - previous) / 1000) : 1 / 60;
      previous = time;
      clock += dt;
      pointer.influence += ((pointer.active ? 1 : 0) - pointer.influence) * (1 - Math.exp(-dt * 7));
      const smoothing = 1 - Math.exp(-dt * 4.2);
      context.clearRect(0, 0, width, height);
      const rgb = dark ? "125,181,255" : "37,99,235";
      const range = 185;

      // A soft halo follows the pointer; the dots are attracted locally rather
      // than chasing the cursor as a single dense swarm.
      if (pointer.influence > 0.005) {
        const glow = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 135);
        glow.addColorStop(0, `rgba(${rgb},${(dark ? 0.10 : 0.065) * pointer.influence})`);
        glow.addColorStop(1, `rgba(${rgb},0)`);
        context.fillStyle = glow;
        context.fillRect(pointer.x - 135, pointer.y - 135, 270, 270);
      }

      const positions = particles.map((p) => {
        const homeX = p.x + Math.sin(clock * p.speed + p.phase) * 12;
        const homeY = p.y + Math.cos(clock * p.speed * 0.8 + p.phase) * 15;
        const dx = pointer.x - homeX, dy = pointer.y - homeY;
        const distance = Math.hypot(dx, dy);
        const pull = Math.max(0, 1 - distance / range) * pointer.influence;
        p.offsetX += (dx * pull * 0.52 - p.offsetX) * smoothing;
        p.offsetY += (dy * pull * 0.52 - p.offsetY) * smoothing;
        return { x: homeX + p.offsetX, y: homeY + p.offsetY, p, pull };
      });

      // Connect nearby dots only, with a restrained technical-grid aesthetic.
      context.lineWidth = 0.6;
      const linkRange = width < 700 ? 67 : 96;
      for (let i = 0; i < positions.length; i++) {
        const a = positions[i];
        for (let j = i + 1; j < positions.length; j++) {
          const b = positions[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance >= linkRange) continue;
          const alpha = (1 - distance / linkRange) * (dark ? 0.16 : 0.105) * (1 + Math.max(a.pull, b.pull));
          context.strokeStyle = `rgba(${rgb},${alpha})`;
          context.beginPath();
          context.moveTo(a.x, a.y);
          context.lineTo(b.x, b.y);
          context.stroke();
        }
      }
      for (const { x, y, p, pull } of positions) {
        context.fillStyle = `rgba(${rgb},${Math.min(0.85, p.alpha + pull * 0.35)})`;
        context.beginPath();
        context.arc(x, y, p.radius + pull * 0.8, 0, Math.PI * 2);
        context.fill();
      }

      frame = window.requestAnimationFrame(draw);
    };

    const configure = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      if (motion.matches || document.hidden) {
        context.clearRect(0, 0, width, height);
        leave();
        pointer.influence = 0;
        return;
      }
      resize();
      frame = window.requestAnimationFrame(draw);
    };

    const themeObserver = new MutationObserver(() => {
      dark = document.documentElement.dataset.theme !== "light";
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const onPointerMode = () => { if (!finePointer.matches) leave(); };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);
    window.addEventListener("resize", configure);
    document.addEventListener("visibilitychange", configure);
    motion.addEventListener("change", configure);
    finePointer.addEventListener("change", onPointerMode);
    configure();

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      themeObserver.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
      window.removeEventListener("resize", configure);
      document.removeEventListener("visibilitychange", configure);
      motion.removeEventListener("change", configure);
      finePointer.removeEventListener("change", onPointerMode);
    };
  }, []);

  return <canvas ref={canvasRef} className="landing-particles" aria-hidden="true" />;
}
