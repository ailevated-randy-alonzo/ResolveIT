import { useEffect, useRef } from "react";

export type ParticleMotion = "system" | "on" | "off";
type Particle = {
  x: number; y: number; radius: number; phase: number; speed: number;
  offsetX: number; offsetY: number; alpha: number;
};

/** Visible static field even with reduced motion; optional ambient movement
 * and a separately layered cursor ring. Native pointer remains unchanged. */
export default function LandingParticles({ mode }: { mode: ParticleMotion }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const followerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const follower = followerRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !follower) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animate = () => mode === "on" || (mode === "system" && !motion.matches);
    const pointer = { x: 0, y: 0, followX: 0, followY: 0, active: false, influence: 0 };
    let width = 1, height = 1, frame = 0, previous = 0, clock = 0;
    const particles: Particle[] = [];
    let dark = document.documentElement.dataset.theme !== "light";

    const resize = () => {
      const oldWidth = width, oldHeight = height;
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      const count = Math.min(125, Math.max(width < 700 ? 30 : 65,
        Math.round(width * height / (width < 700 ? 14000 : 10000))));
      for (const p of particles) {
        p.x *= width / oldWidth;
        p.y *= height / oldHeight;
      }
      if (particles.length > count) particles.length = count;
      while (particles.length < count) {
        particles.push({
          x: Math.random() * width, y: Math.random() * height,
          radius: 1.15 + Math.random() * 1.5, phase: Math.random() * Math.PI * 2,
          speed: 0.3 + Math.random() * 0.4,
          offsetX: 0, offsetY: 0, alpha: 0.45 + Math.random() * 0.35,
        });
      }
    };
    const move = (event: PointerEvent) => {
      if (!animate() || event.pointerType === "touch") return;
      if (!pointer.active) {
        pointer.followX = event.clientX;
        pointer.followY = event.clientY;
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    };
    const leave = () => { pointer.active = false; follower.dataset.active = "false"; };
    const out = (event: PointerEvent) => { if (!event.relatedTarget) leave(); };

    const render = (dt: number) => {
      const moving = animate();
      clock += moving ? dt : 0;
      pointer.influence = moving ? pointer.influence +
        ((pointer.active ? 1 : 0) - pointer.influence) * (1 - Math.exp(-dt * 8)) : 0;
      const smoothing = 1 - Math.exp(-dt * 7);
      if (moving && pointer.active) {
        pointer.followX += (pointer.x - pointer.followX) * (1 - Math.exp(-dt * 15));
        pointer.followY += (pointer.y - pointer.followY) * (1 - Math.exp(-dt * 15));
        follower.style.transform = `translate3d(${pointer.followX}px, ${pointer.followY}px, 0)`;
        follower.dataset.active = "true";
      } else {
        follower.dataset.active = "false";
      }
      context.clearRect(0, 0, width, height);
      const rgb = dark ? "128,185,255" : "37,99,235";
      if (pointer.influence > 0.005) {
        const glow = context.createRadialGradient(pointer.followX, pointer.followY, 0, pointer.followX, pointer.followY, 190);
        glow.addColorStop(0, `rgba(${rgb},${(dark ? 0.22 : 0.14) * pointer.influence})`);
        glow.addColorStop(1, `rgba(${rgb},0)`);
        context.fillStyle = glow;
        context.fillRect(pointer.followX - 190, pointer.followY - 190, 380, 380);
      }
      const positions = particles.map((p) => {
        const homeX = p.x + Math.sin(clock * p.speed + p.phase) * 20;
        const homeY = p.y + Math.cos(clock * p.speed * 0.8 + p.phase) * 24;
        const dx = pointer.followX - homeX, dy = pointer.followY - homeY;
        const pull = Math.max(0, 1 - Math.hypot(dx, dy) / 220) * pointer.influence;
        p.offsetX = moving ? p.offsetX + (dx * pull * 0.85 - p.offsetX) * smoothing : 0;
        p.offsetY = moving ? p.offsetY + (dy * pull * 0.85 - p.offsetY) * smoothing : 0;
        return { x: homeX + p.offsetX, y: homeY + p.offsetY, p, pull };
      });
      context.lineWidth = 0.7;
      const linkRange = width < 700 ? 72 : 110;
      for (let i = 0; i < positions.length; i++) {
        const a = positions[i];
        for (let j = i + 1; j < positions.length; j++) {
          const b = positions[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance >= linkRange) continue;
          const alpha = (1 - distance / linkRange) * (dark ? 0.27 : 0.19) * (1 + Math.max(a.pull, b.pull));
          context.strokeStyle = `rgba(${rgb},${alpha})`;
          context.beginPath();
          context.moveTo(a.x, a.y);
          context.lineTo(b.x, b.y);
          context.stroke();
        }
      }
      for (const { x, y, p, pull } of positions) {
        context.fillStyle = `rgba(${rgb},${Math.min(0.95, p.alpha + pull * 0.25)})`;
        context.beginPath();
        context.arc(x, y, p.radius + pull * 0.9, 0, Math.PI * 2);
        context.fill();
      }
    };
    const draw = (time: number) => {
      frame = 0;
      if (!animate() || document.hidden) return;
      const dt = previous ? Math.min(0.04, (time - previous) / 1000) : 1 / 60;
      previous = time;
      render(dt);
      frame = window.requestAnimationFrame(draw);
    };
    const configure = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      canvas.dataset.motion = animate() ? "on" : "off";
      if (!animate() || document.hidden) {
        leave();
        pointer.influence = 0;
      }
      if (document.hidden) return;
      resize();
      render(0);
      if (animate()) frame = window.requestAnimationFrame(draw);
    };
    const themeObserver = new MutationObserver(() => {
      dark = document.documentElement.dataset.theme !== "light";
      if (!document.hidden && !animate()) render(0);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerout", out);
    window.addEventListener("blur", leave);
    window.addEventListener("resize", configure);
    document.addEventListener("visibilitychange", configure);
    motion.addEventListener("change", configure);
    configure();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      themeObserver.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerout", out);
      window.removeEventListener("blur", leave);
      window.removeEventListener("resize", configure);
      document.removeEventListener("visibilitychange", configure);
      motion.removeEventListener("change", configure);
      leave();
    };
  }, [mode]);

  return <>
    <canvas ref={canvasRef} className="landing-particles" aria-hidden="true" />
    <div ref={followerRef} className="landing-cursor-follower" aria-hidden="true" data-active="false" />
  </>;
}
