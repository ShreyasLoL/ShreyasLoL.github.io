// Mobile navigation toggle
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// Instant copy-to-clipboard feedback for email
const copyBtn = document.querySelector(".copy-btn");
if (copyBtn) {
  copyBtn.addEventListener("click", async () => {
    const text = copyBtn.getAttribute("data-copy");
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = "Copied";
      setTimeout(() => {
        copyBtn.textContent = "Copy";
      }, 1600);
    } catch {
      copyBtn.textContent = "Copy";
    }
  });
}

// Subtle spring-smoothed micro dot-matrix cursor field
const canvas = document.getElementById("dot-matrix");
if (canvas) {
  const ctx = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const SPACING = 26;
  const BASE_RADIUS = 1.0;
  const INFLUENCE_RADIUS = 155;

  let width = 0;
  let height = 0;
  let dpr = 1;

  // Target pointer and critically-damped spring state
  let targetX = -9999;
  let targetY = -9999;
  let pointerActive = false;
  let springX = -9999;
  let springY = -9999;
  let velX = 0;
  let velY = 0;
  let rafId = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    const cols = Math.ceil(width / SPACING) + 1;
    const rows = Math.ceil(height / SPACING) + 1;
    const offsetX = (width % SPACING) / 2;
    const offsetY = (height % SPACING) / 2;

    for (let r = 0; r < rows; r++) {
      const y = offsetY + r * SPACING;
      for (let c = 0; c < cols; c++) {
        const x = offsetX + c * SPACING;

        if (!pointerActive || reducedMotion || !finePointer) {
          ctx.fillStyle = "rgba(17, 17, 19, 0.12)";
          ctx.beginPath();
          ctx.arc(x, y, BASE_RADIUS, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        const dx = x - springX;
        const dy = y - springY;
        const dist = Math.hypot(dx, dy);

        if (dist < INFLUENCE_RADIUS) {
          const t = 1 - dist / INFLUENCE_RADIUS;
          const ease = t * t; // smooth falloff
          const angle = Math.atan2(dy, dx);
          const push = ease * 4.5;
          const px = x + Math.cos(angle) * push;
          const py = y + Math.sin(angle) * push;

          // Subtle micro-dash elongation + Antigravity-inspired multi-hue highlight near cursor
          const dashLen = BASE_RADIUS * 2 + ease * 5.5;
          const alpha = 0.16 + ease * 0.62;
          const ratio = Math.min(Math.max(x / Math.max(width, 1), 0), 1);
          const rCol = Math.round(217 * (1 - ratio) + 59 * ratio);
          const gCol = Math.round(119 * (1 - ratio) + 91 * ratio);
          const bCol = Math.round(6 * (1 - ratio) + 219 * ratio);

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(angle);
          ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.roundRect(-dashLen / 2, -BASE_RADIUS, dashLen, BASE_RADIUS * 2, BASE_RADIUS);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = "rgba(17, 17, 19, 0.12)";
          ctx.beginPath();
          ctx.arc(x, y, BASE_RADIUS, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function step() {
    // Spring parameters (stiffness & damping for smooth momentum)
    const stiffness = 0.14;
    const damping = 0.72;

    velX = (velX + (targetX - springX) * stiffness) * damping;
    velY = (velY + (targetY - springY) * stiffness) * damping;
    springX += velX;
    springY += velY;

    draw();

    const settled =
      Math.abs(targetX - springX) < 0.15 &&
      Math.abs(targetY - springY) < 0.15 &&
      Math.abs(velX) < 0.05 &&
      Math.abs(velY) < 0.05;

    if (!settled) {
      rafId = requestAnimationFrame(step);
    } else {
      rafId = 0;
    }
  }

  function kick() {
    if (!rafId && !reducedMotion && finePointer) {
      rafId = requestAnimationFrame(step);
    }
  }

  window.addEventListener("resize", resize);

  if (!reducedMotion && finePointer) {
    window.addEventListener("pointermove", (e) => {
      if (!pointerActive) {
        springX = e.clientX;
        springY = e.clientY;
        pointerActive = true;
      }
      targetX = e.clientX;
      targetY = e.clientY;
      kick();
    });

    document.addEventListener("pointerleave", () => {
      pointerActive = false;
      draw();
    });
  }

  resize();
}
