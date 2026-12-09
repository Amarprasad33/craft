import { useEffect, useRef } from 'react';
import { FRAG, VERT } from './ditherShader';

/* ─────────────────────────────────────────────────────────
 * DITHER FIELD (experiment)
 *
 * A field of 4px dots, ordered-dithered (Bayer 8×8) from slow,
 * warped, upward-drifting noise, behind the block page. Restless
 * while the question is open; it settles once an intent is saved.
 *
 *      0ms   field fades in over 600ms
 *   typing   each keystroke sends a ripple out from the input
 *     save   energy eases 1 → 0.3 over ~1.2s (slower, sparser)
 *  pointer   dots within ~140px of the cursor brighten a little
 *
 * Reduced motion: one still frame, no ripples or pointer.
 * Hidden tab: the loop stops. No WebGL: renders nothing.
 * ───────────────────────────────────────────────────────── */

const FIELD = {
  cell: 4, // dot pitch, CSS px
  gap: 1, // gap between dots, CSS px
  scale: 0.022, // noise frequency per cell
  drift: 0.07, // noise units per second at full energy
  calmEnergy: 0.3, // energy once an intent is saved
  settleMs: 1200, // time to reach the calm energy
  fadeInMs: 600,
  alpha: 0.55,
  clear: { rx: 0.36, ry: 0.32 }, // clear ellipse around the text column, fraction of w/h
  ripple: { speed: 420, width: 22, life: 1.6 }, // CSS px/s, ring half-width CSS px, s
  pointerRadius: 140, // CSS px
  maxDpr: 2,
};

// Which token colours the dots, per block type.
const TONE_VAR = { idle: '--color-fg-3', session: '--color-accent', strict: '--color-fg' } as const;
export type DitherTone = keyof typeof TONE_VAR;

type Pulse = { x: number; y: number; t0: number };

export function DitherField(props: {
  tone: DitherTone;
  calm: boolean;
  // Increments on every keystroke; each change sends a ripple from `originRef`.
  pulse: number;
  originRef: React.RefObject<HTMLElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({
    tone: props.tone,
    target: props.calm ? FIELD.calmEnergy : 1,
    pulses: [] as Pulse[],
    pointer: { x: 0, y: 0, on: 0 },
    redraw: () => {},
  });

  useEffect(() => {
    live.current.tone = props.tone;
    live.current.redraw();
  }, [props.tone]);

  useEffect(() => {
    live.current.target = props.calm ? FIELD.calmEnergy : 1;
    live.current.redraw();
  }, [props.calm]);

  const originRef = props.originRef;
  useEffect(() => {
    if (props.pulse === 0) return;
    const el = originRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;
    const r = el.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    // Screen px → canvas CSS px (the craft stage scales the page down).
    const k = canvas.clientWidth / (c.width || 1);
    const pulses = live.current.pulses;
    pulses.push({ x: (r.left - c.left + r.width / 2) * k, y: (r.top - c.top + r.height / 2) * k, t0: performance.now() });
    if (pulses.length > 4) pulses.shift();
  }, [props.pulse, originRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
    if (!gl) return;

    // Program, buffer and uniform locations; rebuilt if the GPU drops the
    // context. The context itself is never thrown away here: React (StrictMode
    // in dev) remounts onto this same canvas, and getContext hands back the
    // same context, so losing it on cleanup would leave a dead canvas.
    type Resources = {
      program: WebGLProgram;
      buf: WebGLBuffer | null;
      U: Record<string, WebGLUniformLocation | null>;
    };
    const setup = (): Resources | null => {
      if (gl.isContextLost()) return null;
      const compile = (type: number, src: string) => {
        const sh = gl.createShader(type);
        if (!sh) throw new Error('createShader failed');
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
        return sh;
      };
      let program: WebGLProgram;
      try {
        const p = gl.createProgram();
        if (!p) throw new Error('createProgram failed');
        program = p;
        gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
        gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'link');
      } catch (e) {
        console.warn('DitherField disabled:', e);
        return null;
      }
      gl.useProgram(program);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(program, 'a_pos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      const u = (name: string) => gl.getUniformLocation(program, name);
      return {
        program,
        buf,
        U: {
          res: u('u_res'), cell: u('u_cell'), gap: u('u_gap'), scale: u('u_scale'), phase: u('u_phase'),
          energy: u('u_energy'), color: u('u_color'), alpha: u('u_alpha'), clear: u('u_clear'),
          pointer: u('u_pointer'), pulses: u('u_pulses'), ripple: u('u_ripple'), pointerRadius: u('u_pointerRadius'),
        },
      };
    };
    let res = setup();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, FIELD.maxDpr);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    // Token colour as 0..1 RGB; re-read now and then so theme switches show.
    let color = [0.5, 0.5, 0.5];
    let colorReadAt = -Infinity;
    const readColor = (now: number) => {
      if (now - colorReadAt < 500) return;
      colorReadAt = now;
      const raw = getComputedStyle(canvas).getPropertyValue(TONE_VAR[live.current.tone]).trim();
      const m = raw.match(/^#([0-9a-f]{6})$/i);
      if (m) color = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
    };

    let energy = live.current.target;
    let phase = 0;
    let last = performance.now();
    const start = last;
    let raf = 0;

    const draw = (now: number) => {
      if (!res || gl.isContextLost()) return;
      const { U } = res;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const still = reduced.matches;
      const state = live.current;
      // Ease energy toward its target; accumulate drift so slowing never jumps.
      energy = still ? state.target : energy + (state.target - energy) * (1 - Math.exp(-dt / (FIELD.settleMs / 3000)));
      phase += dt * FIELD.drift * (0.25 + 0.75 * energy);
      readColor(now);

      const w = canvas.width;
      const h = canvas.height;
      gl.uniform2f(U.res, w, h);
      gl.uniform1f(U.cell, FIELD.cell * dpr);
      gl.uniform1f(U.gap, FIELD.gap * dpr);
      gl.uniform1f(U.scale, FIELD.scale);
      gl.uniform1f(U.phase, still ? 3.7 : phase);
      gl.uniform1f(U.energy, energy);
      gl.uniform3f(U.color, color[0], color[1], color[2]);
      gl.uniform1f(U.alpha, FIELD.alpha * (still ? 1 : Math.min(1, (now - start) / FIELD.fadeInMs)));
      gl.uniform4f(U.clear, w / 2, h / 2, w * FIELD.clear.rx, h * FIELD.clear.ry);
      gl.uniform3f(U.ripple, FIELD.ripple.speed * dpr, FIELD.ripple.width * dpr, FIELD.ripple.life);
      gl.uniform1f(U.pointerRadius, FIELD.pointerRadius * dpr);
      const p = state.pointer;
      gl.uniform3f(U.pointer, p.x * dpr, p.y * dpr, still ? 0 : p.on);

      state.pulses = state.pulses.filter((q) => (now - q.t0) / 1000 < FIELD.ripple.life);
      const pulses = new Float32Array(16);
      if (!still) {
        state.pulses.forEach((q, i) => pulses.set([q.x * dpr, q.y * dpr, (now - q.t0) / 1000, 1], i * 4));
      }
      gl.uniform4fv(U.pulses, pulses);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      draw(now);
      if (!reduced.matches && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const restart = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    live.current.redraw = () => { if (reduced.matches) draw(performance.now()); };

    const onPointer = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const k = canvas.clientWidth / (r.width || 1);
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      live.current.pointer = { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k, on: inside ? 1 : 0 };
    };
    const onLeave = () => { live.current.pointer.on = 0; };

    // GPU reset: stop until the browser restores the context, then rebuild.
    const onLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      res = null;
    };
    const onRestored = () => {
      res = setup();
      resize();
      restart();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const ro = new ResizeObserver(() => { resize(); draw(performance.now()); });
    ro.observe(canvas);
    resize();
    restart();
    document.addEventListener('visibilitychange', restart);
    reduced.addEventListener('change', restart);
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('visibilitychange', restart);
      reduced.removeEventListener('change', restart);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      live.current.redraw = () => {};
      // Free what we made, but keep the context (see setup above).
      if (res && !gl.isContextLost()) {
        gl.deleteProgram(res.program);
        gl.deleteBuffer(res.buf);
      }
      res = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
