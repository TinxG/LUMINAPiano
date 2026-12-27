export const PART_AUTO_COLORS = [
  '#3dfff2',
  '#f72585',
  '#ffe566',
  '#7b6cff',
  '#2ee6a6',
  '#ff8a3d',
  '#4cc9f0',
  '#c77dff',
  '#ff5d8f',
  '#b6f25c'
];

export const EFFECT_STYLES = [
  { id: 'flow', label: '流光' },
  { id: 'crystal', label: '晶光' },
  { id: 'ember', label: '焰雾' },
  { id: 'silk', label: '轻纱' }
];

const VALID_STYLES = new Set(EFFECT_STYLES.map((item) => item.id));

export function sanitizeHexList(value, limit = 8) {
  if (!Array.isArray(value)) return [];
  const colors = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const hex = item.trim().toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(hex) || colors.includes(hex)) continue;
    colors.push(hex);
    if (colors.length >= limit) break;
  }
  return colors;
}

export function normalizeEffectStyle(value) {
  return VALID_STYLES.has(value) ? value : 'flow';
}

export function normalizeParticleLevel(value) {
  if (value === null || value === undefined || value === '' || value === 'follow') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  const int = Math.trunc(num);
  if (int < -1) return -1;
  if (int > 3) return 3;
  return int;
}

export function pickNextPartColor(usedColors = []) {
  const taken = new Set(
    usedColors
      .filter((color) => typeof color === 'string')
      .map((color) => color.trim().toLowerCase())
  );
  for (const hex of PART_AUTO_COLORS) {
    if (!taken.has(hex)) return hex;
  }
  return PART_AUTO_COLORS[usedColors.length % PART_AUTO_COLORS.length];
}

export function stripMidiExt(filename) {
  return (filename || '').replace(/\.(mid|midi)$/i, '').trim();
}

export function createPart({
  id,
  name,
  filename = '',
  buffer = null,
  song,
  flowColors = [],
  smokeColors = [],
  particleLevel = null,
  effectStyle = 'flow',
  visible = true,
  muted = false,
  isDemo = false
}) {
  const fallback = stripMidiExt(filename) || '未命名声部';
  const resolvedName = (name && name !== '未命名曲目') ? name : (song?.title && song.title !== '未命名曲目' ? song.title : fallback);
  return {
    id,
    name: resolvedName,
    filename,
    buffer,
    song,
    visible: visible !== false,
    muted: !!muted,
    isDemo: !!isDemo,
    style: {
      flowColors: sanitizeHexList(flowColors),
      smokeColors: sanitizeHexList(smokeColors),
      particleLevel: normalizeParticleLevel(particleLevel),
      effectStyle: normalizeEffectStyle(effectStyle)
    }
  };
}

export function resolvePartPrimaryColor(part, fallbackColor = '#3dfff2') {
  return part?.style?.flowColors?.[0] || fallbackColor;
}

function buildMergedGrid(primarySong, duration) {
  const baseGrid = Array.isArray(primarySong?.grid) ? primarySong.grid : [];
  if (!baseGrid.length) {
    const bpm = Math.max(1, primarySong?.bpm || 120);
    const beat = 60 / bpm;
    const grid = [];
    const total = Math.ceil(duration / beat) + 1;
    for (let i = 0; i < total; i++) grid.push({ t: i * beat, down: i % 4 === 0 });
    return grid;
  }
  const grid = baseGrid.map((item) => ({ t: item.t, down: !!item.down }));
  const last = grid[grid.length - 1];
  if (last.t < duration) {
    const step = grid.length >= 2
      ? Math.max(0.1, grid[grid.length - 1].t - grid[grid.length - 2].t)
      : 60 / Math.max(1, primarySong?.bpm || 120);
    let idx = grid.length;
    for (let t = last.t + step; t <= duration + step; t += step) {
      grid.push({ t, down: idx % 4 === 0 });
      idx++;
    }
  }
  return grid;
}

export function mergeParts(parts) {
  if (!Array.isArray(parts) || !parts.length) return null;
  const primary = parts[0];
  const notes = [];
  const partsById = Object.create(null);
  let duration = 0;

  for (const part of parts) {
    const song = part.song;
    if (!song) continue;
    duration = Math.max(duration, song.duration || 0);
    partsById[part.id] = {
      id: part.id,
      name: part.name,
      visible: part.visible !== false,
      muted: !!part.muted
    };
    for (const note of song.notes) {
      notes.push({
        midi: note.midi,
        start: note.start,
        end: note.end,
        velocity: note.velocity,
        partId: part.id
      });
    }
  }

  notes.sort((a, b) => a.start - b.start || a.midi - b.midi);
  const title = parts.length === 1
    ? primary.name
    : `${primary.name} 等 ${parts.length} 声部`;

  return {
    title,
    bpm: primary.song?.bpm || 120,
    duration: Math.max(0.5, duration),
    notes,
    grid: buildMergedGrid(primary.song, Math.max(0.5, duration)),
    parts: parts.map((part) => partsById[part.id]).filter(Boolean),
    partsById
  };
}
