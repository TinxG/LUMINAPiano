import { clamp } from '../util.js';
import { detectChord, spellNotes } from './detect.js';
import { drawHarmonyOverlay } from './staff.js';

export const HARMONY_DEFAULTS = {
  enabled: false,
  color: '',
  opacity: 90,
  scale: 100,
  x: 0.5,
  y: 0.08,
  backdrop: true,
  accidental: 'auto',
  source: 'all'
};

const HOLD_GRACE = 0.16;
const FADE_TIME = 0.28;

export function sanitizeHarmonyConfig(input = {}) {
  const hex = typeof input.color === 'string' && /^#[0-9a-f]{6}$/i.test(input.color.trim())
    ? input.color.trim().toLowerCase()
    : '';
  const accidental = input.accidental === 'sharp' || input.accidental === 'flat' ? input.accidental : 'auto';
  const source = input.source === 'live' ? 'live' : 'all';
  const rawX = Number(input.x);
  const rawY = Number(input.y);
  const x = Number.isFinite(rawX) ? clamp(rawX, 0, 1) : HARMONY_DEFAULTS.x;
  const y = Number.isFinite(rawY) ? clamp(rawY, 0, 1) : HARMONY_DEFAULTS.y;
  return {
    enabled: !!input.enabled,
    color: hex,
    opacity: clamp(Math.round(Number(input.opacity ?? HARMONY_DEFAULTS.opacity) || 0), 15, 100),
    scale: clamp(Math.round(Number(input.scale ?? HARMONY_DEFAULTS.scale) || 100), 70, 140),
    x,
    y,
    backdrop: input.backdrop !== false,
    accidental,
    source
  };
}

export function createHarmony(initialConfig = {}) {
  let config = sanitizeHarmonyConfig({ ...HARMONY_DEFAULTS, ...initialConfig });
  let lastKey = '';
  let currentNotes = [];
  let activeChord = null;
  let heldChord = null;
  let silentFor = 0;
  let lastBounds = null;
  let hovered = false;
  let dragging = false;

  function recompute(midis) {
    const detected = detectChord(midis, { accidental: config.accidental });
    if (!detected) {
      currentNotes = [];
      activeChord = null;
      return;
    }
    currentNotes = detected.notes || spellNotes(midis, detected, config.accidental);
    if (detected.root) {
      activeChord = detected;
      heldChord = detected;
      silentFor = 0;
    } else {
      activeChord = null;
    }
  }

  return {
    getConfig() {
      return { ...config };
    },
    setConfig(partial) {
      const prevAcc = config.accidental;
      config = sanitizeHarmonyConfig({ ...config, ...partial });
      if (config.accidental !== prevAcc) lastKey = '';
      if (!config.enabled) {
        lastBounds = null;
        hovered = false;
        dragging = false;
      }
    },
    isEnabled() {
      return config.enabled;
    },
    sourceMode() {
      return config.source;
    },
    getBounds() {
      return config.enabled ? lastBounds : null;
    },
    hitTest(px, py) {
      if (!config.enabled || !lastBounds) return false;
      return (
        px >= lastBounds.x
        && px <= lastBounds.x + lastBounds.w
        && py >= lastBounds.y
        && py <= lastBounds.y + lastBounds.h
      );
    },
    setHovered(value) {
      hovered = !!value;
    },
    setDragging(value) {
      dragging = !!value;
    },
    dragTo(nextBoxX, nextBoxY) {
      if (!lastBounds) return { x: config.x, y: config.y };
      const nextX = lastBounds.availW > 0
        ? clamp((nextBoxX - lastBounds.margin) / lastBounds.availW, 0, 1)
        : 0.5;
      const nextY = lastBounds.availH > 0
        ? clamp((nextBoxY - lastBounds.margin) / lastBounds.availH, 0, 1)
        : 0.08;
      config = { ...config, x: nextX, y: nextY };
      return { x: nextX, y: nextY };
    },
    reset() {
      lastKey = '';
      currentNotes = [];
      activeChord = null;
      heldChord = null;
      silentFor = 0;
    },
    update(midis, dt) {
      if (!config.enabled) return;
      const clean = [...new Set((midis || []).filter((m) => m >= 21 && m <= 108))].sort((a, b) => a - b);
      const key = `${config.accidental}:${clean.join(',')}`;
      if (key !== lastKey) {
        lastKey = key;
        recompute(clean);
      }
      if (activeChord) {
        silentFor = 0;
      } else if (heldChord) {
        silentFor += Math.max(0, dt || 0);
        if (silentFor >= HOLD_GRACE + FADE_TIME) {
          heldChord = null;
        }
      }
    },
    draw(ctx, { width, hitY, themeAccent, interactive = true }) {
      if (!config.enabled) {
        lastBounds = null;
        return;
      }
      const color = config.color || themeAccent || '#3dfff2';
      let chord = activeChord;
      let chordAlpha = 1;
      if (!chord && heldChord) {
        chord = heldChord;
        if (silentFor > HOLD_GRACE) {
          chordAlpha = clamp(1 - (silentFor - HOLD_GRACE) / FADE_TIME, 0, 1);
        }
      }
      const bounds = drawHarmonyOverlay(ctx, {
        width,
        hitY,
        color,
        opacity: config.opacity / 100,
        scale: config.scale / 100,
        x: config.x,
        y: config.y,
        backdrop: config.backdrop,
        hovered: interactive && hovered,
        dragging: interactive && dragging,
        notes: currentNotes,
        chord,
        chordAlpha
      });
      if (interactive) lastBounds = bounds;
    }
  };
}
