import { clamp } from '../util.js';
import { detectChord, spellNotes } from './detect.js';
import { drawHarmonyOverlay } from './staff.js';

export const HARMONY_DEFAULTS = {
  enabled: false,
  color: '',
  opacity: 90,
  scale: 100,
  position: 'top-center',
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
  const position = input.position === 'top-right' ? 'top-right' : 'top-center';
  const accidental = input.accidental === 'sharp' || input.accidental === 'flat' ? input.accidental : 'auto';
  const source = input.source === 'live' ? 'live' : 'all';
  return {
    enabled: !!input.enabled,
    color: hex,
    opacity: clamp(Math.round(Number(input.opacity ?? HARMONY_DEFAULTS.opacity) || 0), 15, 100),
    scale: clamp(Math.round(Number(input.scale ?? HARMONY_DEFAULTS.scale) || 100), 70, 140),
    position,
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
    },
    isEnabled() {
      return config.enabled;
    },
    sourceMode() {
      return config.source;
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
    draw(ctx, { width, hitY, themeAccent }) {
      if (!config.enabled) return;
      const color = config.color || themeAccent || '#3dfff2';
      let chord = activeChord;
      let chordAlpha = 1;
      if (!chord && heldChord) {
        chord = heldChord;
        if (silentFor > HOLD_GRACE) {
          chordAlpha = clamp(1 - (silentFor - HOLD_GRACE) / FADE_TIME, 0, 1);
        }
      }
      drawHarmonyOverlay(ctx, {
        width,
        hitY,
        color,
        opacity: config.opacity / 100,
        scale: config.scale / 100,
        position: config.position,
        backdrop: config.backdrop,
        notes: currentNotes,
        chord,
        chordAlpha
      });
    }
  };
}
