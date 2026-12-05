import { createSignal, onCleanup, onMount } from "solid-js";

export interface BlackHoleProps {
  class?: string;
  speed?: number;
  density?: number;
}

interface Particle {
  angle: number;
  radius: number;
  disk: boolean;
  phase: number;
  born: number;
}

const TAU = Math.PI * 2;

function charFor(value: number): string {
  if (value < 0.35) return " ";
  if (value < 0.9) return ".";
  if (value < 1.7) return ":";
  if (value < 2.7) return "-";
  if (value < 3.9) return "=";
  if (value < 5.2) return "+";
  if (value < 6.8) return "*";
  if (value < 8.6) return "#";
  return "@";
}

/**
 * A pure-text black hole: a particle accretion disk plus a lensed halo drawn
 * into a character grid, one <pre> update per frame. No canvas, no WebGL.
 */
export function BlackHole(props: BlackHoleProps) {
  let host: HTMLDivElement | undefined;
  let screen: HTMLPreElement | undefined;

  const [ready, setReady] = createSignal(false);

  onMount(() => {
    if (!host || !screen) return;

    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cols = 0;
    let rows = 0;
    let particles: Particle[] = [];
    let stars: Array<{ index: number; char: string }> = [];
    let grid = new Float32Array(0);
    let frame = 0;
    let raf = 0;
    let last = 0;
    let accumulator = 0;
    let running = true;
    let disposed = false;

    const speed = Math.max(0.2, Math.min(2.5, props.speed ?? 1));
    const density = Math.max(0.2, Math.min(2.5, props.density ?? 1));
    const interval = 1000 / 30;

    let cx = 0;
    let cy = 0;
    let rMax = 1;

    const measure = (): void => {
      const style = getComputedStyle(screen!);
      const probe = document.createElement("span");
      probe.textContent = "M".repeat(20);
      probe.style.position = "absolute";
      probe.style.visibility = "hidden";
      probe.style.whiteSpace = "pre";
      probe.style.font = style.font;
      probe.style.letterSpacing = style.letterSpacing;
      screen!.appendChild(probe);
      const rect = probe.getBoundingClientRect();
      screen!.removeChild(probe);
      const charWidth = rect.width > 0 ? rect.width / 20 : 7.2;
      const charHeight = rect.height > 0 ? rect.height : 15;
      const bounds = host!.getBoundingClientRect();
      cols = Math.max(32, Math.min(120, Math.floor(bounds.width / charWidth)));
      rows = Math.max(16, Math.min(52, Math.floor(bounds.height / charHeight)));
      cx = (cols - 1) / 2;
      cy = (rows - 1) / 2;
      rMax = Math.max(6, Math.min(cols * 0.46, rows * 0.98));
      grid = new Float32Array(cols * rows);
      screen!.style.fontSize = "";
      screen!.textContent = "";

      const count = Math.round(
        Math.min(760, Math.max(200, cols * rows * 0.1 * density)),
      );
      particles = Array.from({ length: count }, (_, index) => {
        const disk = index % 6 !== 0;
        return {
          angle: Math.random() * TAU,
          radius: rMax * (0.12 + Math.random() * 0.96),
          disk,
          phase: Math.random() * TAU,
          born: 0,
        };
      });

      stars = [];
      const starCount = Math.max(10, Math.floor(cols * rows * 0.006));
      for (let index = 0; index < starCount; index += 1) {
        const cell = Math.floor(Math.random() * cols * rows);
        const char = Math.random() > 0.72 ? "+" : Math.random() > 0.4 ? "." : "·";
        stars.push({ index: cell, char });
      }
    };

    const render = (time: number, dt: number): void => {
      grid.fill(0);
      frame += 1;

      for (const particle of particles) {
        const radius = particle.radius;
        particle.angle += (0.42 + 5.2 / (radius + 2)) * dt * speed;
        particle.radius -= (0.85 + 7.5 / (radius * 0.55 + 3)) * dt * speed;
        if (particle.radius <= 1.35) {
          particle.radius = rMax * (0.86 + Math.random() * 0.3);
          particle.angle = Math.random() * TAU;
          particle.phase = Math.random() * TAU;
          particle.born = time;
        }

        const yScale = particle.disk ? 0.43 : 0.66;
        const x = Math.round(cx + Math.cos(particle.angle) * particle.radius);
        const y = Math.round(cy + Math.sin(particle.angle) * particle.radius * yScale);
        if (x < 0 || x >= cols || y < 0 || y >= rows) continue;

        const age = Math.min(1, (time - particle.born) / 900);
        const depth = particle.disk ? (Math.sin(particle.angle) >= 0 ? 1 : 0.52) : 0.76;
        const heat = 0.55 + (1 - particle.radius / rMax) * 1.9;
        const flicker = 0.78 + Math.sin(time * 0.006 + particle.phase) * 0.22;
        grid[y * cols + x] += age * depth * heat * flicker * (particle.disk ? 1 : 0.55);
      }

      // Photon ring: lensed light hugging the event horizon.
      const ringSteps = Math.max(64, Math.round(rMax * 9));
      for (let step = 0; step < ringSteps; step += 1) {
        const angle = (step / ringSteps) * TAU;
        const pulse = 1.35 + Math.sin(angle * 3 + time * 0.0035) * 0.35;
        const x = Math.round(cx + Math.cos(angle) * 2.45);
        const y = Math.round(cy + Math.sin(angle) * 2.45 * 0.62);
        if (x < 0 || x >= cols || y < 0 || y >= rows) continue;
        grid[y * cols + x] += pulse;
      }

      const lines: string[] = [];
      for (let y = 0; y < rows; y += 1) {
        let line = "";
        for (let x = 0; x < cols; x += 1) {
          const dx = x - cx;
          const dy = (y - cy) / 0.62;
          const distance = Math.hypot(dx, dy);
          if (distance < 2.05) {
            line += " ";
            continue;
          }
          let value = grid[y * cols + x]!;
          if (distance < 2.7) value += 0.6 - Math.abs(distance - 2.45);
          if (value < 0.35 && frame % 2 === 0) {
            const star = stars.find((entry) => entry.index === y * cols + x);
            if (star) {
              line += star.char;
              continue;
            }
          }
          line += charFor(value);
        }
        lines.push(line);
      }

      screen!.textContent = lines.join("\n");
    };

    const loop = (time: number): void => {
      if (disposed) return;
      raf = requestAnimationFrame(loop);
      if (!running) {
        last = time;
        return;
      }
      if (!last) last = time;
      const dt = Math.min(0.08, (time - last) / 1000);
      last = time;
      accumulator += dt * 1000;
      if (accumulator < interval) return;
      accumulator = 0;
      render(time, dt);
    };

    const start = (): void => {
      if (reduced) {
        render(performance.now(), 0);
        return;
      }
      raf = requestAnimationFrame(loop);
    };

    measure();
    setReady(true);
    start();

    const observer = new ResizeObserver(() => {
      if (disposed) return;
      measure();
      render(performance.now(), 0);
    });
    observer.observe(host);

    const onVisibility = (): void => {
      running = !document.hidden;
      if (running) last = 0;
    };
    document.addEventListener("visibilitychange", onVisibility);

    onCleanup(() => {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    });
  });

  return (
    <div ref={host} class={`orbit-blackhole ${props.class ?? ""}`} aria-hidden="true">
      <pre ref={screen} class="orbit-blackhole-text" style={{ visibility: ready() ? "visible" : "hidden" }}>
        {" "}
      </pre>
    </div>
  );
}
