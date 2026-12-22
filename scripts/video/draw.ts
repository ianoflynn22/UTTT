// Drawing only: turns a game state plus a few animation values into one 1080x1920 frame.
import { createCanvas, GlobalFonts, type SKRSContext2D } from "@napi-rs/canvas";
import { createRequire } from "node:module";
import type { GameState, Mark, Move } from "../../src/lib/game";
import { winLines } from "./positions";

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// The site's own dark theme (src/styles.css), converted to hex.
export const C = {
  bg: "#090d16",
  card: "#131a28",
  cell: "#0c111b",
  grid: "#2f3848",
  border: "#2a3242",
  text: "#f3f1ec",
  muted: "#929cae",
  X: "#ff6467",
  O: "#4fd4ae",
  plus: "#f8bf3b",
};

const require = createRequire(import.meta.url);
const face = (pkg: string, weight: string, file: string, name: string) =>
  GlobalFonts.registerFromPath(
    require.resolve(`@expo-google-fonts/${pkg}/${weight}/${file}.ttf`),
    name,
  );
face("space-grotesk", "700Bold", "SpaceGrotesk_700Bold", "Display");
face("dm-sans", "500Medium", "DMSans_500Medium", "Body");

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Everything that can change between frames. Progress values run 0 to 1. */
export interface View {
  state: GameState;
  title: string;
  sub: string;
  titleIn: number;
  /** Mark being placed, and how far its pop has got. */
  pop: { move: Move; p: number } | null;
  /** Small board being claimed. */
  claim: { b: number; p: number } | null;
  /** Frame flying from the played cell to the board it sends the opponent to. */
  send: { from: Move; to: number | null; p: number; mark: Mark } | null;
  /** The line through the big board. */
  beam: number;
  /** Light the boards the next player may use. */
  showActive: boolean;
  /** Extra outlines the script asks for. */
  boards: { b: number; color: string }[];
  cells: { m: Move; color: string }[];
  /** Countdown left, 1 to 0, or null when hidden. */
  timer: number | null;
  footer: string;
  shake: number;
  zoom: number;
  dim: number;
  /** Seconds since the video began, for the slow pulse on the active board. */
  clock: number;
}

export const ease = (p: number) => 1 - Math.pow(1 - p, 3);
const back = (p: number) => 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2);
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

export const BOARD: Rect = { x: 110, y: 560, w: 860, h: 860 };

export function boardRect(s: GameState, b: number): Rect {
  if (!s.ultimate) return BOARD;
  const gap = s.size === 3 ? 16 : 12;
  const w = (BOARD.w - gap * (s.size - 1)) / s.size;
  return {
    x: BOARD.x + (b % s.size) * (w + gap),
    y: BOARD.y + Math.floor(b / s.size) * (w + gap),
    w,
    h: w,
  };
}

export function cellRect(s: GameState, m: Move): Rect {
  const r = boardRect(s, m.b);
  const pad = s.ultimate ? (s.size === 3 ? 12 : 8) : 20;
  const w = (r.w - pad * 2) / s.size;
  return {
    x: r.x + pad + (m.c % s.size) * w,
    y: r.y + pad + Math.floor(m.c / s.size) * w,
    w,
    h: w,
  };
}

const canvas = createCanvas(W, H);
const g = canvas.getContext("2d");

function box(r: Rect, radius: number) {
  g.beginPath();
  g.roundRect(r.x, r.y, r.w, r.h, radius);
}

function mark(m: Mark, r: Rect, scale = 1, weight = 0.13) {
  if (!m || scale <= 0) return;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const k = r.w * 0.29 * scale;
  g.strokeStyle = m === "+" ? C.plus : C[m];
  g.lineWidth = r.w * weight * Math.min(1, scale);
  g.lineCap = "round";
  g.beginPath();
  if (m === "X") {
    g.moveTo(cx - k, cy - k);
    g.lineTo(cx + k, cy + k);
    g.moveTo(cx + k, cy - k);
    g.lineTo(cx - k, cy + k);
  } else if (m === "O") {
    g.arc(cx, cy, k * 1.08, 0, Math.PI * 2);
  } else {
    g.moveTo(cx - k * 1.1, cy);
    g.lineTo(cx + k * 1.1, cy);
    g.moveTo(cx, cy - k * 1.1);
    g.lineTo(cx, cy + k * 1.1);
  }
  g.stroke();
}

/** Text with [x:red] [o:green] [g:gold] spans, wrapped and centred. Returns the bottom. */
function richText(
  ctx: SKRSContext2D,
  text: string,
  y: number,
  size: number,
  maxW: number,
  color: string,
): number {
  type Word = { t: string; c: string };
  const words: Word[] = [];
  for (const part of text.split(/(\[[xog]:[^\]]+\])/)) {
    const span = /^\[([xog]):([^\]]+)\]$/.exec(part);
    const c = span ? { x: C.X, o: C.O, g: C.plus }[span[1] as "x" | "o" | "g"] : color;
    const raw = span ? span[2]! : part;
    raw.split(/\s+/).forEach((t, i) => {
      if (!t) return;
      const glued = i === 0 && !/^\s/.test(raw) && words.length > 0 && /^[.,?!:]/.test(t);
      if (glued) words.push({ t: "\u0000" + t, c });
      else words.push({ t, c });
    });
  }
  ctx.font = `${size}px Display`;
  const space = ctx.measureText(" ").width;
  const width = (w: Word) => ctx.measureText(w.t.replace("\u0000", "")).width;
  const wrap = (limit: number) => {
    const lines: Word[][] = [[]];
    let used = 0;
    for (const w of words) {
      const glued = w.t.startsWith("\u0000");
      const add = width(w) + (used && !glued ? space : 0);
      if (used && used + add > limit && !glued) {
        lines.push([w]);
        used = width(w);
      } else {
        lines.at(-1)!.push(w);
        used += add;
      }
    }
    return lines;
  };
  // Tighten the wrap while the line count holds, so no line is left with one stray word.
  let lines = wrap(maxW);
  if (lines.length > 1) {
    const widest = Math.max(...words.map(width));
    for (let limit = maxW - 20; limit > widest; limit -= 20) {
      const tighter = wrap(limit);
      if (tighter.length > lines.length) break;
      lines = tighter;
    }
  }
  const lh = size * 1.08;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  lines.forEach((line, i) => {
    const total = line.reduce(
      (a, w, k) => a + width(w) + (k && !w.t.startsWith("\u0000") ? space : 0),
      0,
    );
    let x = (W - total) / 2;
    line.forEach((w, k) => {
      if (k && !w.t.startsWith("\u0000")) x += space;
      ctx.fillStyle = w.c;
      ctx.fillText(w.t.replace("\u0000", ""), x, y + i * lh);
      x += width(w);
    });
  });
  return y + lines.length * lh;
}

function lineCount(text: string, size: number, maxW: number): number {
  g.font = `${size}px Display`;
  let lines = 1;
  let used = 0;
  for (const w of text.replace(/\[[xog]:([^\]]+)\]/g, "$1").split(/\s+/)) {
    const wide = g.measureText(w + " ").width;
    if (used && used + wide > maxW) {
      lines++;
      used = 0;
    }
    used += wide;
  }
  return lines;
}

function drawBoard(v: View) {
  const s = v.state;
  const lines = winLines(s);
  const single = !s.ultimate;
  const radius = single ? 28 : 16;
  for (let b = 0; b < s.boards.length; b++) {
    const r = boardRect(s, b);
    const done = s.ultimate ? s.completed[b] : null;
    const active =
      v.showActive &&
      !s.over &&
      done === null &&
      s.ultimate &&
      (s.target === null || s.target === b);
    const claiming = v.claim?.b === b ? v.claim.p : 1;
    const idle = v.showActive && s.ultimate && !s.over && !active && !done;

    box(r, radius);
    g.fillStyle = C.card;
    g.fill();

    // Cells
    const pad = cellRect(s, { b, c: 0 });
    const inner = { x: pad.x, y: pad.y, w: pad.w * s.size, h: pad.w * s.size };
    box(inner, 8);
    g.fillStyle = C.cell;
    g.fill();
    g.strokeStyle = active ? "#465268" : C.grid;
    g.lineWidth = single ? 6 : 3;
    g.lineCap = "round";
    g.beginPath();
    for (let i = 1; i < s.size; i++) {
      g.moveTo(inner.x + i * pad.w, inner.y + 6);
      g.lineTo(inner.x + i * pad.w, inner.y + inner.h - 6);
      g.moveTo(inner.x + 6, inner.y + i * pad.w);
      g.lineTo(inner.x + inner.w - 6, inner.y + i * pad.w);
    }
    g.stroke();

    const fade = done ? mix(1, 0.16, claiming) : idle ? 0.55 : 1;
    s.boards[b]!.forEach((m, c) => {
      const rect = cellRect(s, { b, c });
      const popping = v.pop && v.pop.move.b === b && v.pop.move.c === c;
      const latest = s.lastMove?.b === b && s.lastMove.c === c && !done;
      if (latest && m) {
        g.globalAlpha = 0.18;
        g.fillStyle = m === "+" ? C.plus : C[m];
        g.fillRect(rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6);
      }
      g.globalAlpha = popping || latest ? Math.max(fade, 0.95 * (done ? fade : 1)) : fade;
      mark(m, rect, popping ? back(v.pop!.p) : 1);
      g.globalAlpha = 1;
    });

    // Claimed board: the line, then a colour wash and the big mark.
    if (done && done !== "D") {
      const owner = s.meta[b] ?? done;
      const color = owner === "+" ? C.plus : C[owner];
      box(r, radius);
      g.globalAlpha = 0.17 * claiming;
      g.fillStyle = color;
      g.fill();
      g.globalAlpha = 0.75 * claiming;
      g.strokeStyle = color;
      g.lineWidth = 4;
      g.stroke();
      g.globalAlpha = 1;
      const line = lines.boards[b];
      if (line && claiming < 1) {
        const a = cellRect(s, { b, c: line[0]! });
        const z = cellRect(s, { b, c: line.at(-1)! });
        g.strokeStyle = C.text;
        g.globalAlpha = 1 - Math.max(0, (claiming - 0.6) / 0.4);
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(a.x + a.w / 2, a.y + a.h / 2);
        const q = Math.min(1, claiming * 2.5);
        g.lineTo(mix(a.x, z.x, q) + a.w / 2, mix(a.y, z.y, q) + a.h / 2);
        g.stroke();
        g.globalAlpha = 1;
      }
      const q = Math.max(0, (claiming - 0.35) / 0.65);
      if (q > 0) mark(owner, r, back(q), 0.12);
    } else if (done === "D") {
      box(r, radius);
      g.globalAlpha = 0.6;
      g.fillStyle = C.card;
      g.fill();
      g.globalAlpha = 1;
    }

    if (active) {
      const pulse = 0.5 + 0.5 * Math.sin(v.clock * 4.2);
      box(r, radius);
      g.strokeStyle = C.plus;
      g.lineWidth = 6;
      g.stroke();
      g.globalAlpha = 0.05 + 0.07 * pulse;
      g.fillStyle = C.plus;
      g.fill();
      g.globalAlpha = 1;
    }
  }

  if (single && s.winner && v.beam > 0) {
    const line = lines.boards[0]!;
    beam(
      cellRect(s, { b: 0, c: line[0]! }),
      cellRect(s, { b: 0, c: line.at(-1)! }),
      C[s.winner],
      v.beam,
      20,
    );
  }
  if (lines.meta && v.beam > 0) {
    beam(boardRect(s, lines.meta[0]!), boardRect(s, lines.meta.at(-1)!), C[s.winner!], v.beam, 26);
  }

  for (const o of v.boards) {
    const r = boardRect(s, o.b);
    box(r, radius);
    g.strokeStyle = o.color;
    g.lineWidth = 8;
    g.stroke();
  }
  for (const o of v.cells) {
    const r = cellRect(s, o.m);
    const pulse = 0.5 + 0.5 * Math.sin(v.clock * 7);
    box({ x: r.x + 4, y: r.y + 4, w: r.w - 8, h: r.h - 8 }, 8);
    g.globalAlpha = 0.2 + 0.2 * pulse;
    g.fillStyle = o.color;
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = o.color;
    g.lineWidth = 6;
    g.stroke();
  }

  if (v.send && v.send.p > 0) {
    const from = cellRect(s, v.send.from);
    const to = v.send.to === null ? BOARD : boardRect(s, v.send.to);
    const p = ease(v.send.p);
    const r = {
      x: mix(from.x, to.x, p),
      y: mix(from.y, to.y, p),
      w: mix(from.w, to.w, p),
      h: mix(from.h, to.h, p),
    };
    box(r, mix(6, radius, p));
    g.globalAlpha = 0.22 * (1 - p) + 0.08;
    g.fillStyle = C.plus;
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = C.plus;
    g.lineWidth = 7;
    g.stroke();
  }
}

function beam(a: Rect, z: Rect, color: string, p: number, width: number) {
  const ax = a.x + a.w / 2;
  const ay = a.y + a.h / 2;
  const dx = z.x + z.w / 2 - ax;
  const dy = z.y + z.h / 2 - ay;
  const over = 0.13;
  const q = ease(p);
  for (const [w, c] of [
    [width + 14, C.bg],
    [width, C.text],
    [width * 0.45, color],
  ] as const) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(ax - dx * over, ay - dy * over);
    g.lineTo(ax - dx * over + dx * (1 + 2 * over) * q, ay - dy * over + dy * (1 + 2 * over) * q);
    g.stroke();
  }
}

export function draw(v: View): Buffer {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.fillStyle = C.bg;
  g.fillRect(0, 0, W, H);

  // Title block sits above the board, bottom-aligned so one or two lines both look right.
  const size = lineCount(v.title, 96, 940) > 2 ? 78 : 96;
  const lines = lineCount(v.title, size, 940);
  const subH = v.sub ? 74 : 0;
  const top = BOARD.y - 46 - subH - lines * size * 1.08;
  g.save();
  const p = ease(v.titleIn);
  g.globalAlpha = p;
  g.translate(0, (1 - p) * 26);
  const bottom = richText(g, v.title, top, size, 940, C.text);
  if (v.sub) {
    g.font = "46px Body";
    g.textAlign = "center";
    g.fillStyle = C.muted;
    g.fillText(v.sub, W / 2, bottom + 16);
  }
  g.restore();

  g.save();
  const cx = BOARD.x + BOARD.w / 2;
  const cy = BOARD.y + BOARD.h / 2;
  g.translate(cx + Math.sin(v.shake * 40) * 16 * v.shake, cy);
  g.scale(v.zoom, v.zoom);
  g.translate(-cx, -cy);
  drawBoard(v);
  g.restore();

  if (v.dim > 0) {
    g.globalAlpha = v.dim;
    g.fillStyle = C.bg;
    g.fillRect(0, BOARD.y - 30, W, BOARD.h + 60);
    g.globalAlpha = 1;
  }

  const y = BOARD.y + BOARD.h + 40;
  if (v.timer !== null) {
    box({ x: BOARD.x, y, w: BOARD.w, h: 18 }, 9);
    g.fillStyle = C.card;
    g.fill();
    if (v.timer > 0.01) {
      box({ x: BOARD.x, y, w: BOARD.w * v.timer, h: 18 }, 9);
      g.fillStyle = v.timer < 0.3 ? C.X : C.plus;
      g.fill();
    }
  }
  if (v.footer) {
    richText(g, v.footer, y + 30, 60, 940, C.text);
  }
  return canvas.data();
}
