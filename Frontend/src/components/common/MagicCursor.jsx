import { useEffect, useRef } from "react";
import { useTheme } from "../../context/theme";

const lightColors = ["#193F7A", "#60A5FA", "#93C5FD", "#A78BFA", "#CBD5E1"];
const darkColors = ["#FFFFFF", "#93C5FD", "#CBD5E1", "#A78BFA", "#60A5FA"];
const emission = 3;

export default function MagicCursor() {
  const canvas = useRef(null);
  const particles = useRef([]);
  const { dark } = useTheme();

  useEffect(() => {
    const surface = canvas.current;
    const dust = particles.current;
    const colors = dark ? darkColors : lightColors;
    const enabled = matchMedia("(any-pointer: fine) and (any-hover: hover) and (prefers-reduced-motion: no-preference)");
    let ctx, frame, last = -Infinity;

    function resize() {
      const scale = Math.min(devicePixelRatio, 2);
      surface.width = Math.round(innerWidth * scale);
      surface.height = Math.round(innerHeight * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }

    function draw(now) {
      frame = null;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        const age = Math.max(0, now - p.start);
        const remaining = 1 - age / p.life;
        if (remaining <= 0) {
          dust.splice(i, 1);
          continue;
        }
        const t = age / 1000;
        const radius = p.radius * Math.sqrt(remaining);
        ctx.save();
        ctx.translate(p.x + p.vx * t, p.y + p.vy * t + 62 * t * t);
        ctx.rotate(p.angle + t);
        ctx.globalAlpha = remaining * 0.85;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        if (p.shape === 0) {
          ctx.shadowBlur = 3;
          ctx.shadowColor = p.color;
          ctx.arc(0, 0, radius, 0, 2 * Math.PI);
        } else {
          const w = p.shape === 1 ? radius : radius * 0.6;
          ctx.moveTo(0, -radius);
          ctx.quadraticCurveTo(0, 0, w, 0);
          ctx.quadraticCurveTo(0, 0, 0, radius);
          ctx.quadraticCurveTo(0, 0, -w, 0);
          ctx.quadraticCurveTo(0, 0, 0, -radius);
        }
        ctx.fill();
        ctx.restore();
      }
      if (dust.length) frame = requestAnimationFrame(draw);
    }

    function emit(event) {
      if (event.pointerType !== "mouse" || document.hidden) return;
      const burst = event.type === "pointerdown";
      const now = performance.now();
      if (!burst && now - last < 40) return;
      last = now;
      const count = burst ? emission * 2 : emission;
      if (dust.length + count > 60) dust.splice(0, dust.length + count - 60);
      for (let i = 0; i < count; i++) {
        const angle = ((i + Math.random()) / count) * 2 * Math.PI;
        const speed = burst ? 36 + Math.random() * 28 : 10 + Math.random() * 16;
        dust.push({
          x: event.clientX, y: event.clientY, start: now,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - (burst ? 12 : 0),
          life: 500 + Math.random() * 400, radius: 1 + Math.random() * 1.5,
          color: colors[Math.floor(Math.random() * colors.length)],
          shape: i % 3, angle,
        });
      }
      if (frame == null) frame = requestAnimationFrame(draw);
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = null;
      dust.length = 0;
      surface.width = surface.height = 0;
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", emit);
      window.removeEventListener("pointerdown", emit);
    }

    function sync() {
      stop();
      if (!enabled.matches || document.hidden) return;
      ctx = surface.getContext("2d");
      if (!ctx) return;
      resize();
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", emit, { passive: true });
      window.addEventListener("pointerdown", emit, { passive: true });
    }

    sync();
    enabled.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop();
      enabled.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [dark]);

  return <canvas ref={canvas} className="magic-cursor" aria-hidden="true" />;
}
