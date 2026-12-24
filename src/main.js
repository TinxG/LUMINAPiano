import { createEngine } from './audio/engine.js';
import { createDemoSong } from './demo/song.js';
import { deleteExportFile, readFinishedExport } from './export/disk.js';
import { encodeSongVideo } from './export/encode.js';
import { createVideoCapture } from './export/video.js';
import { HARMONY_DEFAULTS, sanitizeHarmonyConfig } from './harmony/index.js';
import { bindComputerKeyboard } from './input/keyboard.js';
import { openMidi } from './input/midi.js';
import { parseMidi } from './midi/parse.js';
import {
  EFFECT_STYLES,
  createPart,
  mergeParts,
  normalizeEffectStyle,
  normalizeParticleLevel,
  pickNextPartColor,
  resolvePartPrimaryColor,
  sanitizeHexList
} from './midi/parts.js';
import { encodeMidi } from './midi/write.js';
import { downloadBlob, formatBytes, formatTime, safeName } from './util.js';
import { createRenderer } from './visual/renderer.js';
import { getTheme } from './visual/theme.js';

const STORE = 'lumina-settings-v1';
const PRESET_COLORS = [
  '#3dfff2', '#4cc9f0', '#5b8cff', '#7b6cff',
  '#c77dff', '#f72585', '#ff5d8f', '#ff8a3d',
  '#ffe566', '#b6f25c', '#2ee6a6', '#ffffff'
];
const MODE_LABELS = {
  free: '自由演奏',
  auto: '自动演奏',
  rhythm: '音游模式'
};
const PARTICLE_OPTIONS = [
  ['follow', '跟随全局'],
  ['-1', '关闭'],
  ['0', '柔和'],
  ['1', '标准'],
  ['2', '华丽'],
  ['3', '极致']
];
const ICON_EYE = '<svg class="part-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 8s2.4-4 6.5-4 6.5 4 6.5 4-2.4 4-6.5 4-6.5-4-6.5-4Z"/><circle cx="8" cy="8" r="2"/></svg>';
const ICON_EYE_OFF = '<svg class="part-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 2.5l11 11"/><path d="M6.6 4.2A6.6 6.6 0 0 1 8 4c4.1 0 6.5 4 6.5 4a11.3 11.3 0 0 1-2.1 2.5"/><path d="M9.9 11.7A6.5 6.5 0 0 1 8 12c-4.1 0-6.5-4-6.5-4a11.4 11.4 0 0 1 2.7-3"/></svg>';
const defaults = {
  theme: 'neon',
  particle: 2,
  flow: 78,
  volume: 82,
  speed: 100,
  guide: true,
  liveSound: true,
  darkness: 42,
  blur: 0,
  keyLift: 32,
  clean: false,
  labels: true,
  grid: true,
  bgPulse: false,
  exportFps: 60,
  exportAudio: true,
  flowColors: [],
  smokeColors: [],
  mode: 'free',
  loop: false,
  drums: false,
  octave: 0,
  openSections: ['song'],
  harmony: { ...HARMONY_DEFAULTS }
};

const settings = { ...defaults, ...loadSettings() };
const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const engine = createEngine();
const renderer = createRenderer(canvas);
const capture = createVideoCapture(canvas, () => engine.tapAudio());
renderer.setAfterPaint(() => capture.requestFrame());

const els = {
  play: $('btn-play'),
  stop: $('btn-stop'),
  rec: $('btn-rec'),
  exportMidi: $('btn-export-midi'),
  midiImport: $('btn-midi'),
  addPart: $('btn-add-part'),
  partsAdd: $('btn-parts-add'),
  demo: $('btn-demo'),
  songClear: $('btn-song-clear'),
  video: $('btn-video'),
  exportVideo: $('btn-export-video'),
  seek: $('seek'),
  time: $('time-label'),
  meta: $('song-meta'),
  partsList: $('parts-list'),
  partsEmpty: $('parts-empty'),
  midi: $('midi-select'),
  midiStatus: $('midi-status'),
  live: $('chk-live'),
  guide: $('chk-guide'),
  loop: $('chk-loop'),
  drums: $('chk-drums'),
  labels: $('chk-labels'),
  grid: $('chk-grid'),
  bgPulse: $('chk-bg-pulse'),
  exportFps: $('export-fps'),
  exportAudio: $('chk-export-audio'),
  clean: $('chk-clean'),
  speed: $('speed'),
  speedLabel: $('speed-label'),
  volume: $('volume'),
  volumeLabel: $('volume-label'),
  flow: $('flow'),
  flowLabel: $('flow-label'),
  dark: $('darkness'),
  darkLabel: $('dark-label'),
  blur: $('blur'),
  blurLabel: $('blur-label'),
  lift: $('lift'),
  liftLabel: $('lift-label'),
  theme: $('theme'),
  particle: $('particle'),
  flowSwatches: $('flow-swatches'),
  smokeSwatches: $('smoke-swatches'),
  flowTheme: $('flow-theme'),
  smokeTheme: $('smoke-theme'),
  octave: $('octave-label'),
  toast: $('toast'),
  badge: $('rec-badge'),
  modes: [...document.querySelectorAll('#mode-seg button')],
  sections: [...document.querySelectorAll('#panel details.sec')],
  secMetaSong: $('sec-meta-song'),
  secMetaParts: $('sec-meta-parts'),
  secMetaHarmony: $('sec-meta-harmony'),
  secMetaMode: $('sec-meta-mode'),
  secMetaVisual: $('sec-meta-visual'),
  secMetaVideo: $('sec-meta-video'),
  secMetaMidi: $('sec-meta-midi'),
  secMetaRecord: $('sec-meta-record'),
  harmonyEnabled: $('chk-harmony-enabled'),
  harmonyTheme: $('harmony-theme'),
  harmonySwatches: $('harmony-swatches'),
  harmonyOpacity: $('harmony-opacity'),
  harmonyOpacityLabel: $('harmony-opacity-label'),
  harmonyScale: $('harmony-scale'),
  harmonyScaleLabel: $('harmony-scale-label'),
  harmonyAcc: $('harmony-acc'),
  harmonySource: $('harmony-source'),
  harmonyBackdrop: $('chk-harmony-backdrop')
};

let midiAccess = null;
let selectedId = '*';
let liveTouched = false;
let autoMuted = false;
let parts = [];
let partSeq = 0;
let midiImportMode = 'replace';
const expandedPartIds = new Set();
let lastTake = null;
let seeking = false;
let videoMode = null;
let exportPhase = null;
let pendingVideo = null;
let toastTimer = 0;
let frameAcc = 0;

renderer.setPlayingGetter(() => engine.isPlaying());
renderer.setTimeGetter(() => engine.getSongTime());
renderer.setNowGetter(() => engine.now());
renderer.onFrame((dt) => {
  frameAcc += dt;
  if (frameAcc < 0.1) return;
  frameAcc = 0;
  updateSeek();
});

engine.on('seek', (time) => {
  const song = engine.getSong();
  renderer.setSong(song);
  renderer.beginRun(song, time);
  updateSeek();
});
engine.on('state', () => sync());
engine.on('noteon', ({ midi, velocity }) => {
  renderer.liveDown(midi, velocity);
  if (settings.mode === 'rhythm') renderer.tryHit(midi, engine.getSongTime());
});
engine.on('noteoff', ({ midi }) => renderer.liveUp(midi));
engine.on('pedal', ({ down }) => renderer.setSustain(down));
engine.on('ended', () => {
  if (engine.getSong()) renderer.showResult(settings.mode === 'rhythm' ? 'rhythm' : 'done');
  sync();
});

applySettings();
bindControls();
renderer.start();
refreshMidi();
window.addEventListener('pointerdown', () => engine.resume());
window.addEventListener('resize', () => renderer.resize());

const typing = bindComputerKeyboard({
  initialOctave: settings.octave,
  onDown: (midi, velocity) => {
    if (exportPhase) return;
    engine.resume();
    engine.inputNoteOn(midi, velocity);
  },
  onUp: (midi) => {
    if (exportPhase) return;
    engine.inputNoteOff(midi);
  },
  onOctave: (label, octave) => {
    settings.octave = octave;
    els.octave.textContent = label;
    els.secMetaRecord.textContent = engine.isRecording() ? '录音中' : label;
    saveSettings();
  }
});

const params = new URLSearchParams(location.search);
if (params.has('demo')) {
  loadDemoSong();
  if (params.has('play')) engine.resume().then(() => engine.play());
}

function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(STORE) || '{}');
  } catch {
    return {};
  }
}

function saveSettings() {
  try {
    localStorage.setItem(STORE, JSON.stringify(settings));
  } catch {
    /* ignore private mode */
  }
}

function globalFlowPrimary() {
  return settings.flowColors[0] || getTheme(settings.theme).accent;
}

function partColorOf(part) {
  return resolvePartPrimaryColor(part, globalFlowPrimary());
}

function effectLabelOf(id) {
  return EFFECT_STYLES.find((item) => item.id === id)?.label || '流光';
}

function openSection(name) {
  const details = els.sections.find((item) => item.dataset.sec === name);
  if (details && !details.open) details.open = true;
}

function applyOpenSections() {
  const openSet = new Set(Array.isArray(settings.openSections) ? settings.openSections : defaults.openSections);
  for (const details of els.sections) {
    details.open = openSet.has(details.dataset.sec);
  }
}

function persistOpenSections() {
  settings.openSections = els.sections
    .filter((details) => details.open)
    .map((details) => details.dataset.sec);
  saveSettings();
}

function buildSwatchRow(container, selected, onToggle, customLabel) {
  const extras = selected.filter((hex) => !PRESET_COLORS.includes(hex));
  container.replaceChildren();
  for (const hex of [...PRESET_COLORS, ...extras]) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `swatch${selected.includes(hex) ? ' on' : ''}`;
    chip.style.setProperty('--c', hex);
    chip.title = hex;
    chip.setAttribute('aria-label', hex);
    chip.onclick = () => onToggle(hex, false);
    container.appendChild(chip);
  }
  const picker = document.createElement('input');
  picker.type = 'color';
  picker.className = 'color-custom';
  picker.value = selected.at(-1) || '#3dfff2';
  picker.title = '自定义颜色';
  picker.setAttribute('aria-label', customLabel);
  picker.addEventListener('change', () => onToggle(picker.value.toLowerCase(), true));
  container.appendChild(picker);
}

function renderSwatches(kind) {
  const selected = kind === 'flow' ? settings.flowColors : settings.smokeColors;
  const box = kind === 'flow' ? els.flowSwatches : els.smokeSwatches;
  const button = kind === 'flow' ? els.flowTheme : els.smokeTheme;
  button.classList.toggle('on', selected.length === 0);
  buildSwatchRow(
    box,
    selected,
    (hex, addOnly) => togglePaletteColor(kind, hex, addOnly),
    kind === 'flow' ? '自定义全局瀑布流颜色' : '自定义全局烟雾颜色'
  );
}

function renderHarmonySwatches() {
  const selected = settings.harmony.color ? [settings.harmony.color] : [];
  els.harmonyTheme.classList.toggle('on', selected.length === 0);
  buildSwatchRow(
    els.harmonySwatches,
    selected,
    (hex) => updateHarmony({ color: hex }),
    '自定义和声识别颜色'
  );
}

function updateHarmony(partial) {
  settings.harmony = sanitizeHarmonyConfig({ ...settings.harmony, ...partial });
  renderer.setHarmony(settings.harmony);
  renderHarmonySwatches();
  updateSectionMeta();
  saveSettings();
}

function toggleColorInList(list, hex, addOnly = false) {
  if (!addOnly && list.includes(hex)) return list.filter((item) => item !== hex);
  if (list.includes(hex)) return list;
  return [...list, hex].slice(0, 8);
}

function togglePaletteColor(kind, hex, addOnly = false) {
  const key = kind === 'flow' ? 'flowColors' : 'smokeColors';
  const next = toggleColorInList(settings[key], hex, addOnly);
  settings[key] = next;
  if (kind === 'flow') renderer.setFlowColors(next);
  else renderer.setSmokeColors(next);
  renderSwatches(kind);
  renderParts();
  saveSettings();
}

function clearPalette(kind) {
  const key = kind === 'flow' ? 'flowColors' : 'smokeColors';
  settings[key] = [];
  if (kind === 'flow') renderer.setFlowColors([]);
  else renderer.setSmokeColors([]);
  renderSwatches(kind);
  renderParts();
  saveSettings();
}

function syncPartStyles() {
  renderer.setPartStyles(parts);
  updateSectionMeta();
}

function togglePartPalette(part, kind, hex) {
  const key = kind === 'flow' ? 'flowColors' : 'smokeColors';
  part.style[key] = [hex];
  syncPartStyles();
  renderParts();
}

function clearPartPalette(part, kind) {
  const key = kind === 'flow' ? 'flowColors' : 'smokeColors';
  part.style[key] = [];
  syncPartStyles();
  renderParts();
}

function resetPartVisual(part) {
  const otherColors = parts
    .filter((item) => item.id !== part.id)
    .map((item) => partColorOf(item));
  part.style.flowColors = parts.length > 1 ? [pickNextPartColor(otherColors)] : [];
  part.style.smokeColors = [];
  part.style.particleLevel = null;
  part.style.effectStyle = 'flow';
  syncPartStyles();
  renderParts();
}

function togglePartVisible(part) {
  part.visible = !part.visible;
  const song = engine.getSong();
  if (song?.partsById?.[part.id]) song.partsById[part.id].visible = part.visible;
  syncPartStyles();
  renderParts();
}

function togglePartMuted(part) {
  part.muted = !part.muted;
  const song = engine.getSong();
  if (song?.partsById?.[part.id]) song.partsById[part.id].muted = part.muted;
  engine.refreshSchedule();
  renderParts();
}

function removePart(partId) {
  if (exportPhase) return;
  parts = parts.filter((item) => item.id !== partId);
  expandedPartIds.delete(partId);
  if (!parts.length) {
    clearSong();
    return;
  }
  rebuildMergedSong({ keepTime: false });
  toast(`已移除声部，剩余 ${parts.length} 个声部`);
}

function renderParts() {
  const exporting = exportPhase != null || pendingVideo != null;
  els.partsEmpty.hidden = parts.length > 0;
  els.partsList.replaceChildren();

  for (const part of parts) {
    const color = partColorOf(part);
    const isOpen = expandedPartIds.has(part.id);
    const card = document.createElement('div');
    card.className = `part-card${isOpen ? ' open' : ''}${part.visible ? '' : ' is-hidden'}`;
    card.style.setProperty('--part-color', color);

    const head = document.createElement('div');
    head.className = 'part-head';

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'part-toggle';
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.onclick = () => {
      if (expandedPartIds.has(part.id)) expandedPartIds.delete(part.id);
      else expandedPartIds.add(part.id);
      renderParts();
    };

    const dot = document.createElement('span');
    dot.className = 'part-dot';

    const info = document.createElement('span');
    info.className = 'part-info';
    const name = document.createElement('span');
    name.className = 'part-name';
    name.textContent = part.name;
    name.title = part.filename || part.name;
    const sub = document.createElement('span');
    sub.className = 'part-sub';
    const flags = [];
    flags.push(`${part.song?.notes.length || 0} 音符`);
    flags.push(effectLabelOf(part.style.effectStyle));
    if (!part.visible) flags.push('已隐藏');
    if (part.muted) flags.push('已静音');
    sub.textContent = flags.join(' · ');
    info.append(name, sub);

    const chevron = document.createElement('span');
    chevron.className = 'part-chevron';
    chevron.setAttribute('aria-hidden', 'true');

    toggle.append(dot, info, chevron);

    const actions = document.createElement('div');
    actions.className = 'part-actions';

    const visBtn = document.createElement('button');
    visBtn.type = 'button';
    visBtn.className = `part-pill part-eye${part.visible ? '' : ' off'}`;
    visBtn.innerHTML = part.visible ? ICON_EYE : ICON_EYE_OFF;
    visBtn.title = part.visible ? '隐藏此声部画面' : '显示此声部画面';
    visBtn.setAttribute('aria-label', part.visible ? `隐藏 ${part.name}` : `显示 ${part.name}`);
    visBtn.setAttribute('aria-pressed', String(!part.visible));
    visBtn.disabled = exporting;
    visBtn.onclick = () => togglePartVisible(part);

    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = `part-pill part-mute${part.muted ? ' muted' : ''}`;
    muteBtn.textContent = 'M';
    muteBtn.title = part.muted ? '取消静音' : '静音此声部';
    muteBtn.setAttribute('aria-label', part.muted ? `取消静音 ${part.name}` : `静音 ${part.name}`);
    muteBtn.setAttribute('aria-pressed', String(part.muted));
    muteBtn.disabled = exporting;
    muteBtn.onclick = () => togglePartMuted(part);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'part-pill danger';
    delBtn.textContent = '×';
    delBtn.title = '移除此声部';
    delBtn.setAttribute('aria-label', `移除 ${part.name}`);
    delBtn.disabled = exporting;
    delBtn.onclick = () => removePart(part.id);

    actions.append(visBtn, muteBtn, delBtn);
    head.append(toggle, actions);
    card.appendChild(head);

    if (isOpen) {
      const body = document.createElement('div');
      body.className = 'part-body';

      const fxLabel = document.createElement('div');
      fxLabel.className = 'palette-head';
      fxLabel.innerHTML = '<span>特效风格</span>';
      body.appendChild(fxLabel);

      const seg = document.createElement('div');
      seg.className = 'seg seg-4';
      for (const fx of EFFECT_STYLES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = fx.label;
        btn.className = part.style.effectStyle === fx.id ? 'active' : '';
        btn.onclick = () => {
          part.style.effectStyle = normalizeEffectStyle(fx.id);
          syncPartStyles();
          renderParts();
        };
        seg.appendChild(btn);
      }
      body.appendChild(seg);

      const pLabel = document.createElement('label');
      pLabel.className = 'lbl';
      pLabel.textContent = '粒子浓度';
      const pSelect = document.createElement('select');
      for (const [val, label] of PARTICLE_OPTIONS) {
        pSelect.add(new Option(label, val));
      }
      pSelect.value = part.style.particleLevel == null ? 'follow' : String(part.style.particleLevel);
      pSelect.onchange = () => {
        part.style.particleLevel = normalizeParticleLevel(pSelect.value);
        syncPartStyles();
      };
      body.append(pLabel, pSelect);

      const flowHead = document.createElement('div');
      flowHead.className = 'palette-head';
      const flowTitle = document.createElement('span');
      flowTitle.textContent = '瀑布流颜色';
      const flowFollow = document.createElement('button');
      flowFollow.type = 'button';
      flowFollow.className = `text-btn${part.style.flowColors.length === 0 ? ' on' : ''}`;
      flowFollow.textContent = '跟随全局';
      flowFollow.onclick = () => clearPartPalette(part, 'flow');
      flowHead.append(flowTitle, flowFollow);

      const flowSwatches = document.createElement('div');
      flowSwatches.className = 'swatches';
      buildSwatchRow(
        flowSwatches,
        part.style.flowColors,
        (hex, addOnly) => togglePartPalette(part, 'flow', hex, addOnly),
        `${part.name} 瀑布流颜色`
      );
      body.append(flowHead, flowSwatches);

      const smokeHead = document.createElement('div');
      smokeHead.className = 'palette-head';
      const smokeTitle = document.createElement('span');
      smokeTitle.textContent = '烟雾粒子';
      const smokeFollow = document.createElement('button');
      smokeFollow.type = 'button';
      smokeFollow.className = `text-btn${part.style.smokeColors.length === 0 ? ' on' : ''}`;
      smokeFollow.textContent = '跟随声部';
      smokeFollow.onclick = () => clearPartPalette(part, 'smoke');
      smokeHead.append(smokeTitle, smokeFollow);

      const smokeSwatches = document.createElement('div');
      smokeSwatches.className = 'swatches';
      buildSwatchRow(
        smokeSwatches,
        part.style.smokeColors,
        (hex, addOnly) => togglePartPalette(part, 'smoke', hex, addOnly),
        `${part.name} 烟雾粒子颜色`
      );
      body.append(smokeHead, smokeSwatches);

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'part-reset';
      resetBtn.textContent = '恢复声部默认视觉';
      resetBtn.onclick = () => resetPartVisual(part);
      body.appendChild(resetBtn);

      card.appendChild(body);
    }

    els.partsList.appendChild(card);
  }

  updateSectionMeta();
}

function updateSectionMeta() {
  const song = engine.getSong();
  if (els.secMetaSong) {
    els.secMetaSong.textContent = song
      ? (parts.length > 1 ? `${parts.length} 声部 · ${song.bpm} BPM` : `${song.bpm} BPM`)
      : '未导入';
  }
  if (els.secMetaParts) {
    els.secMetaParts.replaceChildren();
    if (!parts.length) {
      els.secMetaParts.textContent = '无声部';
    } else {
      const dots = document.createElement('span');
      dots.className = 'sec-meta-dots';
      for (const part of parts.slice(0, 5)) {
        const dot = document.createElement('span');
        dot.className = 'sec-meta-dot';
        dot.style.setProperty('--c', partColorOf(part));
        dots.appendChild(dot);
      }
      const label = document.createElement('span');
      label.textContent = `${parts.length} 声部`;
      els.secMetaParts.append(dots, label);
    }
  }
  if (els.secMetaHarmony) {
    els.secMetaHarmony.textContent = settings.harmony.enabled ? '已开启' : '已关闭';
    els.secMetaHarmony.classList.toggle('on', settings.harmony.enabled);
  }
  if (els.secMetaMode) {
    els.secMetaMode.textContent = MODE_LABELS[settings.mode] || '自由演奏';
  }
  if (els.secMetaVisual) {
    els.secMetaVisual.textContent = getTheme(settings.theme).name;
  }
  if (els.secMetaVideo) {
    els.secMetaVideo.textContent = videoMode === 'manual' ? '录制中' : `${settings.exportFps} 帧`;
  }
  if (els.secMetaRecord) {
    els.secMetaRecord.textContent = engine.isRecording() ? '录音中' : els.octave.textContent;
  }
}

function flowLookAhead(value) {
  return 7.4 - (Number(value) / 100) * 6;
}

function flowText(value) {
  if (value < 25) return '缓慢';
  if (value < 45) return '舒缓';
  if (value < 65) return '标准';
  if (value < 82) return '较快';
  return '极快';
}

function applySettings() {
  renderer.setTheme(settings.theme);
  renderer.setMode(settings.mode);
  renderer.setParticleLevel(settings.particle);
  renderer.setLookAhead(flowLookAhead(settings.flow));
  renderer.setDarkness(settings.darkness / 100);
  renderer.setBlur(settings.blur);
  renderer.setKeyLift(settings.keyLift ?? 32);
  renderer.setClean(settings.clean);
  renderer.setShowLabels(settings.labels);
  renderer.setShowGrid(settings.grid !== false);
  renderer.setBgPulse(settings.bgPulse === true);
  settings.exportFps = Number(settings.exportFps) === 30 ? 30 : 60;
  settings.exportAudio = settings.exportAudio !== false;
  settings.flowColors = sanitizeHexList(settings.flowColors);
  settings.smokeColors = sanitizeHexList(settings.smokeColors);
  settings.harmony = sanitizeHarmonyConfig(settings.harmony);
  renderer.setFlowColors(settings.flowColors);
  renderer.setSmokeColors(settings.smokeColors);
  renderer.setHarmony(settings.harmony);
  renderSwatches('flow');
  renderSwatches('smoke');
  renderHarmonySwatches();
  els.harmonyEnabled.checked = settings.harmony.enabled;
  els.harmonyOpacity.value = String(settings.harmony.opacity);
  els.harmonyOpacityLabel.textContent = `${settings.harmony.opacity}%`;
  els.harmonyScale.value = String(settings.harmony.scale);
  els.harmonyScaleLabel.textContent = `${settings.harmony.scale}%`;
  els.harmonyAcc.value = settings.harmony.accidental;
  els.harmonySource.value = settings.harmony.source;
  els.harmonyBackdrop.checked = settings.harmony.backdrop;
  engine.setMode(settings.mode);
  engine.setGuide(settings.guide);
  engine.setLiveSound(settings.liveSound);
  engine.setLoop(settings.loop);
  engine.setVolume(settings.volume / 100);
  engine.setSpeed(settings.speed / 100);
  els.theme.value = settings.theme;
  els.particle.value = String(settings.particle);
  els.flow.value = settings.flow;
  els.flowLabel.textContent = flowText(settings.flow);
  els.dark.value = settings.darkness;
  els.darkLabel.textContent = `${settings.darkness}%`;
  els.blur.value = settings.blur;
  els.blurLabel.textContent = String(settings.blur);
  els.lift.value = settings.keyLift ?? 32;
  els.liftLabel.textContent = String(settings.keyLift ?? 32);
  els.volume.value = settings.volume;
  els.volumeLabel.textContent = `${settings.volume}%`;
  els.speed.value = settings.speed;
  els.speedLabel.textContent = `${(settings.speed / 100).toFixed(2)}×`;
  els.live.checked = settings.liveSound;
  els.guide.checked = settings.guide;
  els.loop.checked = settings.loop;
  els.drums.checked = settings.drums;
  els.labels.checked = settings.labels;
  els.grid.checked = settings.grid;
  els.bgPulse.checked = settings.bgPulse === true;
  els.exportFps.value = String(settings.exportFps);
  els.exportAudio.checked = settings.exportAudio;
  els.clean.checked = settings.clean;
  for (const button of els.modes) button.classList.toggle('active', button.dataset.mode === settings.mode);
  applyOpenSections();
  renderParts();
}

function setMode(mode, reset = true) {
  settings.mode = mode;
  engine.setMode(mode);
  renderer.setMode(mode);
  if (mode === 'free' && engine.isPlaying()) engine.pause();
  for (const button of els.modes) button.classList.toggle('active', button.dataset.mode === mode);
  const song = engine.getSong();
  if (reset && song) renderer.beginRun(song, engine.getSongTime());
  saveSettings();
  sync();
}

function sync() {
  const song = engine.getSong();
  const playing = engine.isPlaying();
  const exporting = exportPhase != null || pendingVideo != null;
  els.play.textContent = playing ? '暂停' : '播放';
  els.rec.textContent = engine.isRecording() ? '停止录音' : '录制演奏';
  els.rec.classList.toggle('primary', engine.isRecording());
  els.video.textContent = videoMode === 'manual' ? '停止并保存' : '录制画面';
  els.video.disabled = exporting;
  els.exportVideo.textContent = '导出整曲视频';
  els.exportVideo.disabled = videoMode != null || exporting;
  els.midiImport.disabled = exporting;
  els.addPart.disabled = exporting;
  els.partsAdd.disabled = exporting;
  els.demo.disabled = exporting;
  els.songClear.disabled = !song || exporting;
  $('welcome').hidden = !!song;
  els.exportFps.disabled = exporting;
  els.exportAudio.disabled = exporting;
  els.meta.textContent = song
    ? (parts.length > 1
      ? `${parts.length} 个声部 · ${song.bpm} BPM · ${song.notes.length} 音符`
      : `${song.title} · ${song.bpm} BPM · ${song.notes.length} 音符`)
    : '还没有曲目';
  els.badge.hidden = videoMode !== 'manual';
  els.badge.querySelector('span').textContent = 'REC';
  $('export-mask').hidden = !exporting;
  renderParts();
  updateSeek();
}

function updateSeek() {
  const song = engine.getSong();
  if (!song) {
    els.seek.max = '1';
    els.seek.value = '0';
    els.time.textContent = '0:00 / 0:00';
    return;
  }
  els.seek.max = String(song.duration);
  if (!seeking) els.seek.value = String(engine.getSongTime());
  els.time.textContent = `${formatTime(engine.getSongTime())} / ${formatTime(song.duration)}`;
}

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 3400);
}

function rebuildMergedSong({ keepTime = false } = {}) {
  const prevTime = keepTime ? engine.getSongTime() : 0;
  const wasPlaying = keepTime && engine.isPlaying();
  const merged = mergeParts(parts);
  renderer.setPartStyles(parts);
  engine.load(merged);
  if (merged && keepTime && prevTime > 0) {
    engine.seek(Math.min(prevTime, merged.duration));
    if (wasPlaying) engine.play();
  }
  if (!merged) {
    if (settings.mode !== 'free') setMode('free');
    else sync();
    return;
  }
  if (!merged.notes.length) {
    toast('没有可演奏的音符。如果这是打击乐，勾选包含打击乐后再试');
    sync();
  } else if (settings.mode === 'free') {
    setMode('auto');
  } else {
    sync();
  }
}

function loadDemoSong() {
  const demo = createDemoSong();
  parts = [createPart({
    id: `part-${++partSeq}`,
    name: '星澜',
    song: demo,
    isDemo: true
  })];
  expandedPartIds.clear();
  rebuildMergedSong();
}

async function readBuffer(file) {
  return new Uint8Array(await file.arrayBuffer());
}

function clearSong() {
  if (exportPhase) return;
  parts = [];
  expandedPartIds.clear();
  renderer.setPartStyles(parts);
  engine.stop();
  engine.load(null);
  if (settings.mode !== 'free') setMode('free');
  else sync();
}

async function importMidiFiles(fileList, { append = false } = {}) {
  const files = [...(fileList || [])].filter(Boolean);
  if (!files.length) return;
  const valid = [];
  for (const file of files) {
    if (file.size > 15 * 1024 * 1024) {
      toast(`${file.name} 文件太大，已跳过`);
      continue;
    }
    valid.push(file);
  }
  if (!valid.length) return;

  const baseParts = append && !(parts.length === 1 && parts[0].isDemo) ? [...parts] : [];
  const nextParts = [...baseParts];
  const added = [];
  let lastError = null;

  for (const file of valid) {
    try {
      const buffer = await readBuffer(file);
      const parsed = parseMidi(buffer, { includeDrums: settings.drums });
      const usedColors = nextParts.map((item) => partColorOf(item));
      const assignDistinct = nextParts.length > 0 || valid.length > 1;
      const flowColors = assignDistinct ? [pickNextPartColor(usedColors)] : [];
      const part = createPart({
        id: `part-${++partSeq}`,
        filename: file.name,
        buffer,
        song: parsed,
        flowColors
      });
      nextParts.push(part);
      added.push(part);
    } catch (error) {
      lastError = error;
    }
  }

  if (!added.length) {
    toast(lastError?.message || '无法解析所选 MIDI');
    return;
  }

  parts = nextParts;
  if (!append) expandedPartIds.clear();
  if (parts.length > 1) openSection('parts');
  rebuildMergedSong();

  if (added.length === 1) {
    toast(append && baseParts.length
      ? `已添加声部 ${added[0].name}（共 ${parts.length} 个声部）`
      : `已导入 ${added[0].name}`);
  } else {
    toast(`已导入 ${added.length} 个声部（当前共 ${parts.length} 个声部）`);
  }
}

async function importImage(file) {
  if (!file) return;
  if (file.size > 30 * 1024 * 1024) return toast('图片太大');
  try {
    const bitmap = await createImageBitmap(file);
    renderer.setBackground(bitmap);
    toast('背景已换上');
  } catch {
    toast('这张图片打不开');
  }
}

async function refreshMidi() {
  try {
    midiAccess = await openMidi(onMidi, () => fillDevices());
    fillDevices();
  } catch (error) {
    const denied = error?.name === 'NotAllowedError' || error?.name === 'SecurityError' || /permission|not granted|denied/i.test(error?.message || '');
    els.midiStatus.textContent = denied ? '未授予 MIDI 权限' : '无法连接设备';
    if (els.secMetaMidi) els.secMetaMidi.textContent = denied ? '未授权' : '不可用';
    toast(denied
      ? '还不能连接电钢琴。请在浏览器地址栏允许 MIDI，并用 Chrome 或 Edge 打开。'
      : (error.message || '没有拿到 MIDI 权限'));
  }
}

function fillDevices() {
  const current = els.midi.value || selectedId || '*';
  els.midi.innerHTML = '';
  els.midi.add(new Option('全部设备', '*'));
  let count = 0;
  let firstName = '';
  if (midiAccess) {
    for (const input of midiAccess.inputs.values()) {
      const name = input.name || 'MIDI 设备';
      if (!firstName) firstName = name;
      els.midi.add(new Option(name, input.id));
      count++;
    }
  }
  if ([...els.midi.options].some((option) => option.value === current)) els.midi.value = current;
  selectedId = els.midi.value || '*';
  if (!count) {
    els.midiStatus.textContent = '没有检测到电钢琴';
    if (els.secMetaMidi) els.secMetaMidi.textContent = '未连接';
  } else {
    els.midiStatus.textContent = count === 1 ? firstName : `已发现 ${count} 台设备`;
    if (els.secMetaMidi) els.secMetaMidi.textContent = count === 1 ? firstName : `${count} 台设备`;
  }
}

function onMidi(message, input) {
  if (exportPhase) return;
  if (selectedId !== '*' && input?.id !== selectedId) return;
  if (!autoMuted && !liveTouched && settings.liveSound) {
    autoMuted = true;
    settings.liveSound = false;
    els.live.checked = false;
    engine.setLiveSound(false);
    saveSettings();
    toast('已检测到电钢琴，已关闭电脑发声，避免声音叠在一起');
  }
  if (message.type === 'on') engine.inputNoteOn(message.note, message.velocity);
  else if (message.type === 'off') engine.inputNoteOff(message.note);
  else engine.inputPedal(message.down);
  const label = input?.name || '已连接';
  els.midiStatus.textContent = label;
  if (els.secMetaMidi) els.secMetaMidi.textContent = label;
}

async function togglePlay() {
  if (exportPhase) return;
  await engine.resume();
  const song = engine.getSong();
  if (!song) return toast('请先导入 MIDI，或播放演示曲');
  if (engine.isPlaying()) {
    engine.pause();
    sync();
    return;
  }
  if (settings.mode === 'free') setMode('auto');
  if (engine.getSongTime() >= song.duration - 0.05) engine.seek(0);
  engine.play();
  sync();
}

async function stopCapture() {
  const ext = capture.ext;
  const blob = await capture.stop();
  renderer.endCapture();
  const prefix = safeName(engine.getSong()?.title || 'live');
  videoMode = null;
  if (blob?.size) downloadBlob(blob, `Lumina-${prefix}.${ext}`);
  else toast('没有录到画面');
  sync();
}

async function toggleVideo() {
  if (exportPhase) return;
  if (capture.active) {
    await stopCapture();
    return;
  }
  try {
    await engine.resume();
    renderer.beginCapture();
    capture.start();
    videoMode = 'manual';
    toast('开始录制画面，再点一次即可保存');
    sync();
  } catch (error) {
    renderer.endCapture();
    toast(error.message || '无法开始录制');
  }
}

function beginExportScreen() {
  pendingVideo = null;
  exportPhase = 'render';
  $('export-title').textContent = '正在导出视频';
  $('export-actions').hidden = true;
  $('export-note').textContent = '正在直接渲染整曲，并写入磁盘。可以先去别的窗口，不要关闭这个页面。完成后会自动弹出下载。';
  $('export-bar-fill').style.width = '0%';
  $('export-progress').textContent = '0%';
}

function showExportProgress(ratio, note, detail) {
  exportPhase = ratio >= 0.98 ? 'save' : 'render';
  if (note) $('export-note').textContent = note;
  const pct = Math.round(Math.max(0, Math.min(1, ratio)) * 100);
  $('export-bar-fill').style.width = `${pct}%`;
  $('export-progress').textContent = detail || `${pct}%`;
}

async function exportSongVideo() {
  if (exportPhase) return;
  if (capture.active) return toast('请先停止当前录制');
  const song = engine.getSong();
  if (!song?.notes.length) return toast('请先导入曲目或播放演示曲');
  const prevMode = settings.mode;
  const prevLoop = engine.isLoop();
  let suspended = false;
  let capturing = false;
  const releaseHold = engine.holdExport();
  const filename = `Lumina-${safeName(song.title)}.mp4`;
  navigator.storage?.persist?.();
  try {
    engine.pause();
    engine.setLoop(false);
    if (prevMode !== 'auto') setMode('auto', false);
    engine.stop();
    beginExportScreen();
    videoMode = 'song';
    sync();
    renderer.suspend();
    suspended = true;
    renderer.beginExport();
    capturing = true;
    renderer.prepareExport(song);
    const saved = await encodeSongVideo({
      song,
      canvas: renderer.exportCanvas(),
      speed: settings.speed / 100,
      volume: settings.volume / 100,
      fps: settings.exportFps,
      audio: settings.exportAudio,
      filename,
      paint: (songTime, dt, now) => renderer.paintExport(songTime, dt, now),
      onProgress: showExportProgress
    });
    if (saved?.file?.size) {
      pendingVideo = { blob: saved.file, filename: saved.filename, size: saved.file.size };
    } else {
      toast('没有生成视频');
    }
  } catch (error) {
    toast(error?.message || '导出失败');
  } finally {
    releaseHold();
    if (capturing) renderer.endCapture();
    renderer.beginRun(engine.getSong(), engine.getSongTime());
    if (suspended) renderer.resume();
    videoMode = null;
    engine.setLoop(prevLoop);
    if (pendingVideo) {
      exportPhase = 'done';
      $('export-title').textContent = '导出完成';
      $('export-note').textContent = `视频已写入这个浏览器（${formatBytes(pendingVideo.size)}）。下载会自动开始。如果没有弹出，或这个页面被关掉，重新打开后仍可点「保存视频」。存完再点「完成」。`;
      $('export-bar-fill').style.width = '100%';
      $('export-progress').textContent = '100%';
      $('export-actions').hidden = false;
    } else {
      exportPhase = null;
      $('export-title').textContent = '正在导出视频';
      $('export-actions').hidden = true;
    }
    if (prevMode !== settings.mode) setMode(prevMode);
    else sync();
    if (pendingVideo) downloadBlob(pendingVideo.blob, pendingVideo.filename);
  }
}

function bindPointer() {
  const pointers = new Map();
  let harmonyDrag = null;
  const pos = (event) => {
    const rect = canvas.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  };
  const velocityFrom = (y) => {
    const rect = canvas.getBoundingClientRect();
    const rel = Math.max(0, Math.min(1, (y - rect.height * 0.78) / (rect.height * 0.22)));
    return Math.round(52 + rel * 70);
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (exportPhase) return;
    if (event.button !== 0) return;
    engine.resume();
    const [x, y] = pos(event);
    if (renderer.hitTestHarmony(x, y)) {
      const bounds = renderer.getHarmonyBounds();
      if (bounds) {
        harmonyDrag = {
          pointerId: event.pointerId,
          offsetX: x - bounds.x,
          offsetY: y - bounds.y
        };
        renderer.setHarmonyDragging(true);
        canvas.style.cursor = 'grabbing';
        canvas.setPointerCapture(event.pointerId);
        return;
      }
    }
    const midi = renderer.hitTest(x, y);
    if (midi == null) return;
    pointers.set(event.pointerId, midi);
    canvas.setPointerCapture(event.pointerId);
    engine.inputNoteOn(midi, velocityFrom(y));
  });
  canvas.addEventListener('pointermove', (event) => {
    const [x, y] = pos(event);
    if (harmonyDrag && harmonyDrag.pointerId === event.pointerId) {
      const next = renderer.dragHarmonyTo(x - harmonyDrag.offsetX, y - harmonyDrag.offsetY);
      settings.harmony = sanitizeHarmonyConfig({ ...settings.harmony, x: next.x, y: next.y });
      return;
    }
    const overHarmony = !pointers.size && renderer.hitTestHarmony(x, y);
    renderer.setHarmonyHovered(overHarmony);
    canvas.style.cursor = overHarmony ? 'grab' : '';
    const midi = overHarmony ? null : renderer.hitTest(x, y);
    renderer.setHovered(midi);
    if (!pointers.has(event.pointerId)) return;
    const prev = pointers.get(event.pointerId);
    if (midi === prev) return;
    if (prev != null) engine.inputNoteOff(prev);
    pointers.set(event.pointerId, midi);
    if (midi != null) engine.inputNoteOn(midi, velocityFrom(y));
  });
  const release = (event) => {
    if (harmonyDrag && harmonyDrag.pointerId === event.pointerId) {
      harmonyDrag = null;
      renderer.setHarmonyDragging(false);
      const [x, y] = pos(event);
      const overHarmony = renderer.hitTestHarmony(x, y);
      renderer.setHarmonyHovered(overHarmony);
      canvas.style.cursor = overHarmony ? 'grab' : '';
      saveSettings();
      return;
    }
    const prev = pointers.get(event.pointerId);
    pointers.delete(event.pointerId);
    renderer.setHovered(null);
    if (prev != null) engine.inputNoteOff(prev);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('dblclick', (event) => {
    if (exportPhase) return;
    const [x, y] = pos(event);
    if (!renderer.hitTestHarmony(x, y)) return;
    updateHarmony({ x: HARMONY_DEFAULTS.x, y: HARMONY_DEFAULTS.y });
  });
}

function bindKeys() {
  window.addEventListener('keydown', (event) => {
    if (exportPhase) {
      event.preventDefault();
      return;
    }
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (event.code === 'Space') {
      if (tag === 'BUTTON' || tag === 'SUMMARY') return;
      event.preventDefault();
      togglePlay();
    } else if (event.code === 'Escape') {
      engine.stop();
      sync();
    } else if (event.code === 'Digit1') setMode('free');
    else if (event.code === 'Digit2') setMode('auto');
    else if (event.code === 'Digit3') setMode('rhythm');
    else if (event.code === 'KeyR' && !event.repeat) toggleRecord();
    else if (event.code === 'KeyV' && !event.repeat) toggleVideo();
    else if (event.altKey && event.code === 'KeyF') {
      event.preventDefault();
      toggleFull();
    }
  });
}

function toggleRecord() {
  if (engine.isRecording()) {
    lastTake = engine.stopRecording();
    const notes = lastTake.filter((event) => event.type === 'on').length;
    toast(notes ? `录好了 ${notes} 个音符，可以导出 MIDI` : '没有录到音符');
  } else {
    engine.startRecording();
    toast('正在录制你的演奏');
  }
  sync();
}

function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}

function openMidiPicker(mode) {
  if (exportPhase) return;
  midiImportMode = mode;
  $('file-midi').click();
}

function bindControls() {
  bindPointer();
  bindKeys();
  for (const details of els.sections) {
    details.addEventListener('toggle', () => {
      persistOpenSections();
    });
  }
  $('btn-collapse').onclick = () => document.body.classList.add('chrome-hidden');
  $('btn-open').onclick = () => document.body.classList.remove('chrome-hidden');
  $('btn-midi-refresh').onclick = () => refreshMidi();
  els.midi.onchange = () => {
    selectedId = els.midi.value;
  };
  els.live.onchange = () => {
    liveTouched = true;
    settings.liveSound = els.live.checked;
    engine.setLiveSound(settings.liveSound);
    saveSettings();
  };
  els.midiImport.onclick = () => openMidiPicker('replace');
  els.addPart.onclick = () => openMidiPicker('append');
  els.partsAdd.onclick = () => openMidiPicker('append');
  $('file-midi').onchange = (event) => {
    importMidiFiles(event.target.files, { append: midiImportMode === 'append' });
    event.target.value = '';
  };
  els.songClear.onclick = () => clearSong();
  els.demo.onclick = () => {
    loadDemoSong();
    toast('已载入演示曲《星澜》');
  };
  els.play.onclick = () => togglePlay();
  els.stop.onclick = async () => {
    if (exportPhase) return;
    if (videoMode) await stopCapture();
    engine.stop();
    sync();
  };
  els.seek.addEventListener('pointerdown', () => {
    if (exportPhase) return;
    seeking = true;
  });
  els.seek.addEventListener('input', () => {
    if (exportPhase) return;
    engine.seek(Number(els.seek.value));
  });
  window.addEventListener('pointerup', () => {
    seeking = false;
  });
  els.loop.onchange = () => {
    if (exportPhase) {
      els.loop.checked = false;
      return;
    }
    settings.loop = els.loop.checked;
    engine.setLoop(settings.loop);
    saveSettings();
  };
  els.speed.oninput = () => {
    if (exportPhase) {
      els.speed.value = String(settings.speed);
      return;
    }
    settings.speed = Number(els.speed.value);
    engine.setSpeed(settings.speed / 100);
    els.speedLabel.textContent = `${(settings.speed / 100).toFixed(2)}×`;
    saveSettings();
  };
  els.volume.oninput = () => {
    settings.volume = Number(els.volume.value);
    engine.setVolume(settings.volume / 100);
    els.volumeLabel.textContent = `${settings.volume}%`;
    saveSettings();
  };
  els.guide.onchange = () => {
    settings.guide = els.guide.checked;
    engine.setGuide(settings.guide);
    saveSettings();
  };
  els.drums.onchange = () => {
    settings.drums = els.drums.checked;
    saveSettings();
    if (!parts.some((part) => part.buffer)) return;
    try {
      for (const part of parts) {
        if (part.buffer) {
          part.song = parseMidi(part.buffer, { includeDrums: settings.drums });
        }
      }
      rebuildMergedSong({ keepTime: true });
    } catch (error) {
      toast(error.message || '重新解析失败');
    }
  };
  for (const button of els.modes) button.onclick = () => setMode(button.dataset.mode);
  els.rec.onclick = () => toggleRecord();
  els.exportMidi.onclick = () => {
    if (!lastTake?.length) return toast('还没有录音');
    const bytes = encodeMidi(lastTake, { bpm: 120, title: 'LUMINA 录音' });
    downloadBlob(new Blob([bytes], { type: 'audio/midi' }), 'Lumina-recording.mid');
  };
  $('btn-oct-down').onclick = () => typing.setOctave(settings.octave - 1);
  $('btn-oct-up').onclick = () => typing.setOctave(settings.octave + 1);
  $('btn-bg').onclick = () => $('file-bg').click();
  $('file-bg').onchange = (event) => {
    importImage(event.target.files?.[0]);
    event.target.value = '';
  };
  $('btn-bg-clear').onclick = () => renderer.clearBackground();
  els.dark.oninput = () => {
    settings.darkness = Number(els.dark.value);
    renderer.setDarkness(settings.darkness / 100);
    els.darkLabel.textContent = `${settings.darkness}%`;
    saveSettings();
  };
  els.blur.oninput = () => {
    settings.blur = Number(els.blur.value);
    renderer.setBlur(settings.blur);
    els.blurLabel.textContent = String(settings.blur);
    saveSettings();
  };
  els.lift.oninput = () => {
    settings.keyLift = Number(els.lift.value);
    renderer.setKeyLift(settings.keyLift);
    els.liftLabel.textContent = String(settings.keyLift);
    saveSettings();
  };
  els.theme.onchange = () => {
    settings.theme = els.theme.value;
    renderer.setTheme(settings.theme);
    renderParts();
    saveSettings();
  };
  els.flowTheme.onclick = () => clearPalette('flow');
  els.smokeTheme.onclick = () => clearPalette('smoke');
  els.harmonyEnabled.onchange = () => updateHarmony({ enabled: els.harmonyEnabled.checked });
  els.harmonyTheme.onclick = () => updateHarmony({ color: '' });
  els.harmonyOpacity.oninput = () => {
    const opacity = Number(els.harmonyOpacity.value);
    els.harmonyOpacityLabel.textContent = `${opacity}%`;
    updateHarmony({ opacity });
  };
  els.harmonyScale.oninput = () => {
    const scale = Number(els.harmonyScale.value);
    els.harmonyScaleLabel.textContent = `${scale}%`;
    updateHarmony({ scale });
  };
  els.harmonyAcc.onchange = () => updateHarmony({ accidental: els.harmonyAcc.value });
  els.harmonySource.onchange = () => updateHarmony({ source: els.harmonySource.value });
  els.harmonyBackdrop.onchange = () => updateHarmony({ backdrop: els.harmonyBackdrop.checked });
  els.particle.onchange = () => {
    settings.particle = Number(els.particle.value);
    renderer.setParticleLevel(settings.particle);
    saveSettings();
  };
  els.flow.oninput = () => {
    settings.flow = Number(els.flow.value);
    renderer.setLookAhead(flowLookAhead(settings.flow));
    els.flowLabel.textContent = flowText(settings.flow);
    saveSettings();
  };
  els.labels.onchange = () => {
    settings.labels = els.labels.checked;
    renderer.setShowLabels(settings.labels);
    saveSettings();
  };
  els.grid.onchange = () => {
    settings.grid = els.grid.checked;
    renderer.setShowGrid(settings.grid);
    saveSettings();
  };
  els.bgPulse.onchange = () => {
    settings.bgPulse = els.bgPulse.checked;
    renderer.setBgPulse(settings.bgPulse);
    saveSettings();
  };
  els.exportFps.onchange = () => {
    settings.exportFps = Number(els.exportFps.value) === 30 ? 30 : 60;
    updateSectionMeta();
    saveSettings();
  };
  els.exportAudio.onchange = () => {
    settings.exportAudio = els.exportAudio.checked;
    saveSettings();
  };
  els.clean.onchange = () => {
    settings.clean = els.clean.checked;
    renderer.setClean(settings.clean);
    saveSettings();
  };
  els.video.onclick = () => toggleVideo();
  els.exportVideo.onclick = () => exportSongVideo();
  $('btn-export-save').onclick = () => {
    if (pendingVideo) downloadBlob(pendingVideo.blob, pendingVideo.filename);
  };
  $('btn-export-done').onclick = () => {
    pendingVideo = null;
    exportPhase = null;
    $('export-title').textContent = '正在导出视频';
    $('export-actions').hidden = true;
    sessionStorage.setItem('lumina-export-dismissed', String(Date.now()));
    setTimeout(() => { deleteExportFile(); }, 180000);
    sync();
  };
  $('btn-full').onclick = () => toggleFull();

  window.addEventListener('dragover', (event) => {
    event.preventDefault();
    if (exportPhase) return;
    $('dropmask').hidden = false;
  });
  window.addEventListener('dragleave', (event) => {
    if (!event.relatedTarget) $('dropmask').hidden = true;
  });
  window.addEventListener('drop', (event) => {
    event.preventDefault();
    $('dropmask').hidden = true;
    if (exportPhase) return;
    const files = [...(event.dataTransfer?.files || [])];
    if (!files.length) return;
    const midis = files.filter((file) => /\.(mid|midi)$/i.test(file.name));
    if (midis.length) {
      const hasRealParts = parts.some((part) => !part.isDemo);
      importMidiFiles(midis, { append: hasRealParts });
      return;
    }
    const image = files.find((file) => file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name));
    if (image) importImage(image);
    else toast('请拖入 MIDI 或图片');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && videoMode === 'manual') toast('页面切到后台后，录制的视频可能会卡顿');
  });
  window.addEventListener('beforeunload', (event) => {
    if (!exportPhase && !pendingVideo) return;
    event.preventDefault();
    event.returnValue = '';
  });
}

document.fonts?.load('800 64px Oxanium');
document.fonts?.load('700 28px "Noto Sans SC"');
sync();
restoreExport();

async function restoreExport() {
  const dismissed = Number(sessionStorage.getItem('lumina-export-dismissed') || 0);
  if (dismissed && Date.now() - dismissed < 200000) {
    setTimeout(() => { deleteExportFile(); }, 180000);
    return;
  }
  const saved = await readFinishedExport();
  if (!saved || exportPhase || pendingVideo) return;
  pendingVideo = { blob: saved.file, filename: saved.filename, size: saved.size };
  exportPhase = 'done';
  $('export-title').textContent = '上次的视频还在';
  $('export-note').textContent = `上次导出的视频还在这个浏览器里（${formatBytes(saved.size)}）。点「保存视频」存到电脑，存完再点「完成」。`;
  $('export-bar-fill').style.width = '100%';
  $('export-progress').textContent = '100%';
  $('export-actions').hidden = false;
  sync();
}
