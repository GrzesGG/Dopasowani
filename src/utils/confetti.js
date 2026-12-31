// Lekki generator konfetti na osobnym <canvas> bez dodatkowych bibliotek
export function fireConfetti({ intense = false } = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const canvas = document.createElement("canvas");
  canvas.style.position = "fixed";
  canvas.style.inset = "0";
  canvas.style.width = "100vw";
  canvas.style.height = "100vh";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "95";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);

  const colors = ["#F59E0B", "#2563EB", "#DC2626", "#16A34A", "#9333EA", "#EC4899", "#FACC15"];
  const count = intense ? 150 : 75;
  const particles = Array.from({ length: count }, (_, idx) => {
    const fromLeft = idx % 2 === 0;
    const angle = fromLeft
      ? -Math.PI / 3 + (Math.random() - 0.5) * 0.7
      : (-2 * Math.PI) / 3 + (Math.random() - 0.5) * 0.7;
    const speed = 7 + Math.random() * (intense ? 11 : 8);
    return {
      x: fromLeft ? w * 0.12 : w * 0.88,
      y: h * 0.78,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3,
      size: 6 + Math.random() * 7,
      color: colors[idx % colors.length],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.28,
      life: 1,
      shape: idx % 3 === 0 ? "circle" : "rect",
    };
  });

  const startedAt = performance.now();
  const maxMs = intense ? 3400 : 2300;

  function frame(now) {
    const elapsed = now - startedAt;
    ctx.clearRect(0, 0, w, h);

    let alive = 0;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.vx *= 0.99;
      p.rot += p.vrot;
      p.life = Math.max(0, 1 - elapsed / maxMs);

      if (p.life > 0 && p.y < h + 40) {
        alive++;
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        }
        ctx.restore();
      }
    }

    if (alive > 0 && elapsed < maxMs) {
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
    }
  }

  requestAnimationFrame(frame);
}
