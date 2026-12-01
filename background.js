// Decorative binary rain.
// The canvas is hidden from assistive technology in the HTML, so this file only
// ever paints pixels. Nothing here affects the calculator's behavior.

(() => {
  const canvas = document.getElementById("binary-rain");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  if (!context) return;

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const FONT_SIZE = 15;
  const LINE_HEIGHT = 18;
  const COLUMN_GAP = 32;
  const MAX_DPR = 2;
  const POINTER_RADIUS = 120;
  const PULSE_DURATION = 900;
  const GLYPHS = ["0", "1"];

  let width = 0;
  let height = 0;
  let columns = [];
  let frameId = 0;
  let lastTime = 0;
  let resizeTimer = 0;
  let pulseStart = 0;

  const pointer = { x: 0, y: 0, active: false };

  const randomBetween = (min, max) => min + Math.random() * (max - min);

  function randomGlyphs(length = 24) {
    return Array.from(
      { length },
      () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
    );
  }

  function createColumn(x) {
    return {
      x,
      y: randomBetween(0, height),
      speed: randomBetween(20, 70),
      length: Math.floor(randomBetween(5, 16)),
      opacity: randomBetween(0.1, 0.28),
      glyphs: randomGlyphs(),
      flipIn: randomBetween(0.1, 0.5),
    };
  }

  function resetColumn(column) {
    column.y = -randomBetween(0, height * 0.35) - column.length * LINE_HEIGHT;
    column.speed = randomBetween(20, 70);
    column.length = Math.floor(randomBetween(5, 16));
    column.opacity = randomBetween(0.1, 0.28);
    column.glyphs = randomGlyphs();
    column.flipIn = randomBetween(0.1, 0.5);
  }

  function buildColumns() {
    const gap = width < 520 ? 28 : COLUMN_GAP;
    columns = [];

    for (let x = gap / 2; x < width; x += gap) {
      columns.push(createColumn(x + randomBetween(-4, 4)));
    }
  }

  function setCanvasSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    // Draw in CSS pixels, but with a sharp backing store for high-DPI screens.
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.font = `600 ${FONT_SIZE}px ui-monospace, "Cascadia Code", Consolas, monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";

    buildColumns();
  }

  function drawColumn(column, pulse, interactive = true) {
    for (let index = 0; index < column.length; index += 1) {
      const y = column.y - index * LINE_HEIGHT;
      if (y < -LINE_HEIGHT || y > height + LINE_HEIGHT) continue;

      let x = column.x;
      let pointerBoost = 0;

      if (interactive && pointer.active) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const distanceSq = dx * dx + dy * dy;

        if (distanceSq < POINTER_RADIUS * POINTER_RADIUS) {
          const distance = Math.sqrt(distanceSq);
          const influence = 1 - distance / POINTER_RADIUS;
          pointerBoost = influence * 0.35;
          x += (dx < 0 ? -1 : 1) * influence * 7;
        }
      }

      const glyph = column.glyphs[index % column.glyphs.length];
      const fade = 1 - index / column.length;

      if (index === 0) {
        context.shadowColor = "rgba(34, 211, 238, 0.8)";
        context.shadowBlur = 12 + pulse * 10 + pointerBoost * 12;
        context.fillStyle = `rgba(165, 243, 252, ${Math.min(
          1,
          column.opacity * 3.2 + pulse * 0.3 + pointerBoost
        )})`;
      } else {
        context.shadowBlur = 0;
        context.fillStyle = `rgba(34, 211, 238, ${Math.min(
          0.9,
          column.opacity * fade + pulse * 0.1 * fade + pointerBoost * fade
        )})`;
      }

      context.fillText(glyph, x, y);
    }

    context.shadowBlur = 0;
  }

  function drawStatic() {
    context.clearRect(0, 0, width, height);
    for (const column of columns) {
      drawColumn(column, 0, false);
    }
  }

  function frame(now) {
    // Clamp delta so a paused tab does not make the rain teleport on return.
    const delta = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (pulseStart && now - pulseStart > PULSE_DURATION) {
      pulseStart = 0;
    }

    const pulse = pulseStart
      ? Math.max(0, 1 - (now - pulseStart) / PULSE_DURATION)
      : 0;
    const speedBoost = 1 + pulse * 0.85;

    context.clearRect(0, 0, width, height);

    for (const column of columns) {
      column.y += column.speed * delta * speedBoost;
      column.flipIn -= delta;

      if (column.flipIn <= 0) {
        const index = Math.floor(Math.random() * column.glyphs.length);
        column.glyphs[index] =
          GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        column.flipIn = randomBetween(0.12, 0.4);
      }

      if (column.y - column.length * LINE_HEIGHT > height) {
        resetColumn(column);
      }

      drawColumn(column, pulse);
    }

    frameId = requestAnimationFrame(frame);
  }

  function start() {
    if (frameId || document.hidden || motionQuery.matches) return;
    lastTime = performance.now();
    frameId = requestAnimationFrame(frame);
  }

  function stop() {
    if (!frameId) return;
    cancelAnimationFrame(frameId);
    frameId = 0;
  }

  function resize() {
    stop();
    setCanvasSize();

    if (motionQuery.matches) {
      drawStatic();
    } else {
      start();
    }
  }

  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 150);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
    } else if (!motionQuery.matches) {
      start();
    }
  });

  const handleMotionChange = () => {
    if (motionQuery.matches) {
      stop();
      drawStatic();
    } else {
      start();
    }
  };

  if (typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", handleMotionChange);
  } else if (typeof motionQuery.addListener === "function") {
    motionQuery.addListener(handleMotionChange);
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    },
    { passive: true }
  );

  const clearPointer = () => {
    pointer.active = false;
  };

  document.documentElement.addEventListener("pointerleave", clearPointer);
  window.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "mouse") clearPointer();
  });
  window.addEventListener("pointercancel", clearPointer);
  window.addEventListener("blur", clearPointer);

  // The converter dispatches this after a successful conversion. The event keeps
  // the two files decoupled: background.js never needs to know how conversion works.
  document.addEventListener("binary:converted", () => {
    if (motionQuery.matches) return;
    pulseStart = performance.now();
  });

  setCanvasSize();

  if (motionQuery.matches) {
    drawStatic();
  } else {
    start();
  }
})();
