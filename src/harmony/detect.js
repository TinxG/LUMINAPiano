const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];

const SHARP_ROOTS = [
  ['C', ''], ['C', '#'], ['D', ''], ['D', '#'], ['E', ''], ['F', ''],
  ['F', '#'], ['G', ''], ['G', '#'], ['A', ''], ['A', '#'], ['B', '']
];

const FLAT_ROOTS = [
  ['C', ''], ['D', 'b'], ['D', ''], ['E', 'b'], ['E', ''], ['F', ''],
  ['G', 'b'], ['G', ''], ['A', 'b'], ['A', ''], ['B', 'b'], ['B', '']
];

const AUTO_MAJOR_ROOTS = [
  ['C', ''], ['D', 'b'], ['D', ''], ['E', 'b'], ['E', ''], ['F', ''],
  ['F', '#'], ['G', ''], ['A', 'b'], ['A', ''], ['B', 'b'], ['B', '']
];

const AUTO_MINOR_ROOTS = [
  ['C', ''], ['C', '#'], ['D', ''], ['E', 'b'], ['E', ''], ['F', ''],
  ['F', '#'], ['G', ''], ['G', '#'], ['A', ''], ['B', 'b'], ['B', '']
];

const SHARP_KEYS = new Set(['G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'Em', 'Bm', 'F#m', 'C#m', 'G#m']);

// Each template defines intervals (semitones from root), optional omitted tones,
// diatonic letter offsets (0..6) per interval for authentic staff spelling,
// display tokens (quality + superscript extensions), and priority rank.
const TEMPLATES = [
  // Triads
  {
    id: 'maj',
    quality: '',
    extensions: [],
    intervals: [0, 4, 7],
    optional: [],
    degrees: { 0: 0, 4: 2, 7: 4 },
    priority: 100
  },
  {
    id: 'min',
    quality: 'm',
    extensions: [],
    intervals: [0, 3, 7],
    optional: [],
    degrees: { 0: 0, 3: 2, 7: 4 },
    priority: 99,
    minorLike: true
  },
  {
    id: 'sus4',
    quality: '',
    extensions: ['sus4'],
    intervals: [0, 5, 7],
    optional: [],
    degrees: { 0: 0, 5: 3, 7: 4 },
    priority: 94
  },
  {
    id: 'sus2',
    quality: '',
    extensions: ['sus2'],
    intervals: [0, 2, 7],
    optional: [],
    degrees: { 0: 0, 2: 1, 7: 4 },
    priority: 93
  },
  {
    id: 'dim',
    quality: 'dim',
    extensions: [],
    intervals: [0, 3, 6],
    optional: [],
    degrees: { 0: 0, 3: 2, 6: 4 },
    priority: 92,
    minorLike: true
  },
  {
    id: 'aug',
    quality: 'aug',
    extensions: [],
    intervals: [0, 4, 8],
    optional: [],
    degrees: { 0: 0, 4: 2, 8: 4 },
    priority: 90
  },
  {
    id: 'b5',
    quality: '',
    extensions: ['b5'],
    intervals: [0, 4, 6],
    optional: [],
    degrees: { 0: 0, 4: 2, 6: 4 },
    priority: 72
  },

  // Sevenths
  {
    id: '7',
    quality: '',
    extensions: ['7'],
    intervals: [0, 4, 7, 10],
    optional: [7],
    degrees: { 0: 0, 4: 2, 7: 4, 10: 6 },
    priority: 98
  },
  {
    id: 'maj7',
    quality: 'maj',
    extensions: ['7'],
    intervals: [0, 4, 7, 11],
    optional: [7],
    degrees: { 0: 0, 4: 2, 7: 4, 11: 6 },
    priority: 98
  },
  {
    id: 'm7',
    quality: 'm',
    extensions: ['7'],
    intervals: [0, 3, 7, 10],
    optional: [7],
    degrees: { 0: 0, 3: 2, 7: 4, 10: 6 },
    priority: 98,
    minorLike: true
  },
  {
    id: 'm7b5',
    quality: 'm',
    extensions: ['7', 'b5'],
    intervals: [0, 3, 6, 10],
    optional: [],
    degrees: { 0: 0, 3: 2, 6: 4, 10: 6 },
    priority: 95,
    minorLike: true
  },
  {
    id: 'dim7',
    quality: 'dim',
    extensions: ['7'],
    intervals: [0, 3, 6, 9],
    optional: [],
    degrees: { 0: 0, 3: 2, 6: 4, 9: 5 },
    priority: 94,
    minorLike: true
  },
  {
    id: 'mMaj7',
    quality: 'm',
    extensions: ['maj7'],
    intervals: [0, 3, 7, 11],
    optional: [7],
    degrees: { 0: 0, 3: 2, 7: 4, 11: 6 },
    priority: 91,
    minorLike: true
  },
  {
    id: '7sus4',
    quality: '',
    extensions: ['7', 'sus4'],
    intervals: [0, 5, 7, 10],
    optional: [7],
    degrees: { 0: 0, 5: 3, 7: 4, 10: 6 },
    priority: 92
  },
  {
    id: '7b5',
    quality: '',
    extensions: ['7', 'b5'],
    intervals: [0, 4, 6, 10],
    optional: [],
    degrees: { 0: 0, 4: 2, 6: 4, 10: 6 },
    priority: 93
  },
  {
    id: '7#5',
    quality: '',
    extensions: ['7', '#5'],
    intervals: [0, 4, 8, 10],
    optional: [],
    degrees: { 0: 0, 4: 2, 8: 4, 10: 6 },
    priority: 91
  },
  {
    id: 'maj7#5',
    quality: 'maj',
    extensions: ['7', '#5'],
    intervals: [0, 4, 8, 11],
    optional: [],
    degrees: { 0: 0, 4: 2, 8: 4, 11: 6 },
    priority: 89
  },
  {
    id: 'maj7b5',
    quality: 'maj',
    extensions: ['7', 'b5'],
    intervals: [0, 4, 6, 11],
    optional: [],
    degrees: { 0: 0, 4: 2, 6: 4, 11: 6 },
    priority: 88
  },
  {
    id: 'maj7sus4',
    quality: 'maj',
    extensions: ['7', 'sus4'],
    intervals: [0, 5, 7, 11],
    optional: [7],
    degrees: { 0: 0, 5: 3, 7: 4, 11: 6 },
    priority: 86
  },

  // Sixths & Adds
  {
    id: '6',
    quality: '',
    extensions: ['6'],
    intervals: [0, 4, 7, 9],
    optional: [],
    degrees: { 0: 0, 4: 2, 7: 4, 9: 5 },
    priority: 92
  },
  {
    id: 'm6',
    quality: 'm',
    extensions: ['6'],
    intervals: [0, 3, 7, 9],
    optional: [],
    degrees: { 0: 0, 3: 2, 7: 4, 9: 5 },
    priority: 91,
    minorLike: true
  },
  {
    id: 'add9',
    quality: '',
    extensions: ['add9'],
    intervals: [0, 2, 4, 7],
    optional: [],
    degrees: { 0: 0, 2: 1, 4: 2, 7: 4 },
    priority: 94
  },
  {
    id: 'madd9',
    quality: 'm',
    extensions: ['add9'],
    intervals: [0, 2, 3, 7],
    optional: [],
    degrees: { 0: 0, 2: 1, 3: 2, 7: 4 },
    priority: 93,
    minorLike: true
  },
  {
    id: 'add11',
    quality: '',
    extensions: ['add11'],
    intervals: [0, 4, 5, 7],
    optional: [],
    degrees: { 0: 0, 4: 2, 5: 3, 7: 4 },
    priority: 86
  },
  {
    id: '6/9',
    quality: '',
    extensions: ['6/9'],
    intervals: [0, 2, 4, 7, 9],
    optional: [7],
    degrees: { 0: 0, 2: 1, 4: 2, 7: 4, 9: 5 },
    priority: 90
  },
  {
    id: 'm6/9',
    quality: 'm',
    extensions: ['6/9'],
    intervals: [0, 2, 3, 7, 9],
    optional: [7],
    degrees: { 0: 0, 2: 1, 3: 2, 7: 4, 9: 5 },
    priority: 89,
    minorLike: true
  },

  // Ninths & Altered Dominants
  {
    id: '9',
    quality: '',
    extensions: ['9'],
    intervals: [0, 2, 4, 7, 10],
    optional: [7],
    degrees: { 0: 0, 2: 1, 4: 2, 7: 4, 10: 6 },
    priority: 96
  },
  {
    id: 'maj9',
    quality: 'maj',
    extensions: ['9'],
    intervals: [0, 2, 4, 7, 11],
    optional: [7],
    degrees: { 0: 0, 2: 1, 4: 2, 7: 4, 11: 6 },
    priority: 96
  },
  {
    id: 'm9',
    quality: 'm',
    extensions: ['9'],
    intervals: [0, 2, 3, 7, 10],
    optional: [7],
    degrees: { 0: 0, 2: 1, 3: 2, 7: 4, 10: 6 },
    priority: 96,
    minorLike: true
  },
  {
    id: 'mMaj9',
    quality: 'm',
    extensions: ['maj9'],
    intervals: [0, 2, 3, 7, 11],
    optional: [7],
    degrees: { 0: 0, 2: 1, 3: 2, 7: 4, 11: 6 },
    priority: 88,
    minorLike: true
  },
  {
    id: '9sus4',
    quality: '',
    extensions: ['9', 'sus4'],
    intervals: [0, 2, 5, 7, 10],
    optional: [7],
    degrees: { 0: 0, 2: 1, 5: 3, 7: 4, 10: 6 },
    priority: 91
  },
  {
    id: '7b9',
    quality: '',
    extensions: ['7', 'b9'],
    intervals: [0, 1, 4, 7, 10],
    optional: [7],
    degrees: { 0: 0, 1: 1, 4: 2, 7: 4, 10: 6 },
    priority: 93
  },
  {
    id: '7#9',
    quality: '',
    extensions: ['7', '#9'],
    intervals: [0, 3, 4, 7, 10],
    optional: [7],
    degrees: { 0: 0, 3: 1, 4: 2, 7: 4, 10: 6 },
    priority: 93
  },
  {
    id: '7#11',
    quality: '',
    extensions: ['7', '#11'],
    intervals: [0, 4, 6, 7, 10],
    optional: [2],
    degrees: { 0: 0, 2: 1, 4: 2, 6: 3, 7: 4, 10: 6 },
    priority: 91
  },
  {
    id: 'maj7#11',
    quality: 'maj',
    extensions: ['7', '#11'],
    intervals: [0, 4, 6, 7, 11],
    optional: [2],
    degrees: { 0: 0, 2: 1, 4: 2, 6: 3, 7: 4, 11: 6 },
    priority: 91
  },
  {
    id: '7b5b9',
    quality: '',
    extensions: ['7', 'b5', 'b9'],
    intervals: [0, 1, 4, 6, 10],
    optional: [],
    degrees: { 0: 0, 1: 1, 4: 2, 6: 4, 10: 6 },
    priority: 89
  },
  {
    id: '7#5#9',
    quality: '',
    extensions: ['7', '#5', '#9'],
    intervals: [0, 3, 4, 8, 10],
    optional: [],
    degrees: { 0: 0, 3: 1, 4: 2, 8: 4, 10: 6 },
    priority: 89
  },
  {
    id: '7#5b9',
    quality: '',
    extensions: ['7', '#5', 'b9'],
    intervals: [0, 1, 4, 8, 10],
    optional: [],
    degrees: { 0: 0, 1: 1, 4: 2, 8: 4, 10: 6 },
    priority: 89
  },
  {
    id: '7b13',
    quality: '',
    extensions: ['7', 'b13'],
    intervals: [0, 4, 7, 8, 10],
    optional: [7, 2],
    degrees: { 0: 0, 2: 1, 4: 2, 7: 4, 8: 5, 10: 6 },
    priority: 90
  },

  // Elevenths & Thirteenths
  {
    id: 'm11',
    quality: 'm',
    extensions: ['11'],
    intervals: [0, 2, 3, 5, 7, 10],
    optional: [7, 2],
    degrees: { 0: 0, 2: 1, 3: 2, 5: 3, 7: 4, 10: 6 },
    priority: 93,
    minorLike: true
  },
  {
    id: '11',
    quality: '',
    extensions: ['11'],
    intervals: [0, 2, 4, 5, 7, 10],
    optional: [4, 7, 2],
    degrees: { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 10: 6 },
    priority: 90
  },
  {
    id: '13',
    quality: '',
    extensions: ['13'],
    intervals: [0, 2, 4, 7, 9, 10],
    optional: [7, 2],
    degrees: { 0: 0, 2: 1, 4: 2, 7: 4, 9: 5, 10: 6 },
    priority: 94
  },
  {
    id: 'maj13',
    quality: 'maj',
    extensions: ['13'],
    intervals: [0, 2, 4, 7, 9, 11],
    optional: [7, 2],
    degrees: { 0: 0, 2: 1, 4: 2, 7: 4, 9: 5, 11: 6 },
    priority: 93
  },
  {
    id: 'm13',
    quality: 'm',
    extensions: ['13'],
    intervals: [0, 2, 3, 7, 9, 10],
    optional: [7, 2],
    degrees: { 0: 0, 2: 1, 3: 2, 7: 4, 9: 5, 10: 6 },
    priority: 93,
    minorLike: true
  },
  {
    id: '13b9',
    quality: '',
    extensions: ['13', 'b9'],
    intervals: [0, 1, 4, 7, 9, 10],
    optional: [7],
    degrees: { 0: 0, 1: 1, 4: 2, 7: 4, 9: 5, 10: 6 },
    priority: 90
  }
];

function mod12(n) {
  return ((n % 12) + 12) % 12;
}

export function spellPitchClass(pc, { pref = 'auto', minorLike = false } = {}) {
  const index = mod12(pc);
  let pair;
  if (pref === 'sharp') pair = SHARP_ROOTS[index];
  else if (pref === 'flat') pair = FLAT_ROOTS[index];
  else pair = (minorLike ? AUTO_MINOR_ROOTS : AUTO_MAJOR_ROOTS)[index];
  return { letter: pair[0], accidental: pair[1] };
}

function spellMidiSimple(midi, pref = 'auto', preferSharp = false) {
  const pc = mod12(midi);
  const mode = pref === 'sharp' || (pref === 'auto' && preferSharp) ? 'sharp' : 'flat';
  const [letter, accidental] = (mode === 'sharp' ? SHARP_ROOTS : FLAT_ROOTS)[pc];
  const letterIdx = LETTERS.indexOf(letter);
  const octave = Math.floor(midi / 12) - 1;
  return {
    midi,
    letter,
    accidental,
    octave,
    staffStep: octave * 7 + letterIdx
  };
}

function spellMidiFromDegree(midi, rootLetterIdx, degreeOffset, fallbackPref, preferSharp) {
  const targetLetterIdx = (rootLetterIdx + degreeOffset) % 7;
  const naturalPc = LETTER_PC[targetLetterIdx];
  const actualPc = mod12(midi);
  let diff = actualPc - naturalPc;
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;
  // Avoid double-sharps / double-flats on piano Grand Staff for readability
  if (diff < -1 || diff > 1) {
    return spellMidiSimple(midi, fallbackPref, preferSharp);
  }
  const accidental = diff === 1 ? '#' : diff === -1 ? 'b' : '';
  const octave = Math.floor((midi - diff) / 12) - 1;
  return {
    midi,
    letter: LETTERS[targetLetterIdx],
    accidental,
    octave,
    staffStep: octave * 7 + targetLetterIdx
  };
}

function evaluateTemplates(pcSet, bassPc, allowOmit5 = true) {
  const pcs = [...pcSet];
  let best = null;

  for (const rootPc of pcs) {
    const relSet = new Set(pcs.map((pc) => mod12(pc - rootPc)));
    for (const tpl of TEMPLATES) {
      const allowed = new Set([...tpl.intervals, ...tpl.optional]);
      let extra = 0;
      for (const iv of relSet) {
        if (!allowed.has(iv)) {
          extra++;
          break;
        }
      }
      if (extra > 0) continue;

      const required = tpl.intervals.filter((iv) => !allowOmit5 || !tpl.optional.includes(iv));
      let missingRequired = false;
      for (const iv of required) {
        if (!relSet.has(iv)) {
          missingRequired = true;
          break;
        }
      }
      if (missingRequired) continue;

      let omittedCount = 0;
      for (const iv of tpl.intervals) {
        if (!relSet.has(iv)) omittedCount++;
      }

      const isRootBass = rootPc === bassPc;
      let score = tpl.priority;
      score += isRootBass ? 24 : 0;
      score -= omittedCount * 8;
      // Prefer exact-size template over sparse higher-extension template
      score -= Math.max(0, tpl.intervals.length - relSet.size) * 4;
      // Slight bonus when full triad/7th fits with zero omissions
      if (omittedCount === 0 && relSet.size === tpl.intervals.length) score += 6;

      if (!best || score > best.score) {
        best = { rootPc, tpl, score, isRootBass };
      }
    }
  }
  return best;
}

function formatPlainLabel(root, accidental, quality, extensions, slash) {
  let out = `${root}${accidental}${quality}${extensions.join('')}`;
  if (slash) out += `/${slash.root}${slash.accidental}`;
  return out;
}

export function spellNotes(midis, chord = null, accidentalPref = 'auto') {
  const sorted = [...new Set(midis.filter((m) => Number.isFinite(m)).map((m) => Math.round(m)))]
    .filter((m) => m >= 21 && m <= 108)
    .sort((a, b) => a - b);

  if (!sorted.length) return [];

  if (!chord || chord.kind === 'single') {
    const singleRoot = chord ? `${chord.root}${chord.accidental}` : '';
    const preferSharp = accidentalPref === 'sharp' || (accidentalPref === 'auto' && singleRoot.includes('#'));
    return sorted.map((midi) => spellMidiSimple(midi, accidentalPref, preferSharp));
  }

  const rootLetterIdx = LETTERS.indexOf(chord.root);
  const rootKey = `${chord.root}${chord.accidental}${chord.quality === 'm' ? 'm' : ''}`;
  const preferSharp = accidentalPref === 'sharp'
    || (accidentalPref === 'auto' && (chord.accidental === '#' || SHARP_KEYS.has(rootKey)));

  return sorted.map((midi) => {
    const iv = mod12(midi - chord.rootPc);
    if (chord.degrees && Object.prototype.hasOwnProperty.call(chord.degrees, iv)) {
      return spellMidiFromDegree(midi, rootLetterIdx, chord.degrees[iv], accidentalPref, preferSharp);
    }
    if (chord.slash && mod12(midi) === chord.slash.pc) {
      const letterIdx = LETTERS.indexOf(chord.slash.root);
      const diff = chord.slash.accidental === '#' ? 1 : chord.slash.accidental === 'b' ? -1 : 0;
      const octave = Math.floor((midi - diff) / 12) - 1;
      return {
        midi,
        letter: chord.slash.root,
        accidental: chord.slash.accidental,
        octave,
        staffStep: octave * 7 + letterIdx
      };
    }
    return spellMidiSimple(midi, accidentalPref, preferSharp);
  });
}

export function detectChord(midis, options = {}) {
  const pref = options.accidental || 'auto';
  const sorted = [...new Set((midis || []).filter((m) => Number.isFinite(m)).map((m) => Math.round(m)))]
    .filter((m) => m >= 21 && m <= 108)
    .sort((a, b) => a - b);

  if (!sorted.length) return null;

  const bassMidi = sorted[0];
  const bassPc = mod12(bassMidi);
  const pcSet = new Set(sorted.map(mod12));

  // Single pitch class (single note or octave doubling)
  if (pcSet.size === 1) {
    const { letter, accidental } = spellPitchClass(bassPc, { pref });
    const result = {
      kind: 'single',
      rootPc: bassPc,
      root: letter,
      accidental,
      quality: '',
      extensions: [],
      slash: null,
      degrees: { 0: 0 },
      label: `${letter}${accidental}`
    };
    result.notes = spellNotes(sorted, result, pref);
    return result;
  }

  // Dyads (2 unique pitch classes)
  if (pcSet.size === 2) {
    const otherPc = [...pcSet].find((pc) => pc !== bassPc);
    const interval = mod12(otherPc - bassPc);
    let dyad = null;
    if (interval === 7) {
      dyad = { rootPc: bassPc, quality: '', extensions: ['5'], degrees: { 0: 0, 7: 4 }, minorLike: false };
    } else if (interval === 4) {
      dyad = { rootPc: bassPc, quality: '', extensions: [], degrees: { 0: 0, 4: 2 }, minorLike: false };
    } else if (interval === 3) {
      dyad = { rootPc: bassPc, quality: 'm', extensions: [], degrees: { 0: 0, 3: 2 }, minorLike: true };
    }
    if (!dyad) {
      return {
        kind: 'notes',
        rootPc: bassPc,
        root: '',
        accidental: '',
        quality: '',
        extensions: [],
        slash: null,
        degrees: null,
        label: '',
        notes: spellNotes(sorted, null, pref)
      };
    }
    const { letter, accidental } = spellPitchClass(dyad.rootPc, { pref, minorLike: dyad.minorLike });
    const result = {
      kind: 'chord',
      rootPc: dyad.rootPc,
      root: letter,
      accidental,
      quality: dyad.quality,
      extensions: dyad.extensions,
      slash: null,
      degrees: dyad.degrees,
      label: formatPlainLabel(letter, accidental, dyad.quality, dyad.extensions, null)
    };
    result.notes = spellNotes(sorted, result, pref);
    return result;
  }

  // 3+ unique pitch classes: full chord matching
  let match = evaluateTemplates(pcSet, bassPc, true);
  let slashOverride = null;

  // Fallback for pop/jazz slash chords where bass is outside the upper chord (e.g. F/G, D/C)
  if (!match && pcSet.size >= 4) {
    const upperSet = new Set([...pcSet].filter((pc) => pc !== bassPc));
    const upperBassPc = mod12(sorted.find((m) => mod12(m) !== bassPc));
    const upperMatch = evaluateTemplates(upperSet, upperBassPc, false);
    if (upperMatch && upperMatch.tpl.intervals.length <= 4) {
      match = upperMatch;
      slashOverride = bassPc;
    }
  }

  if (!match) {
    return {
      kind: 'notes',
      rootPc: bassPc,
      root: '',
      accidental: '',
      quality: '',
      extensions: [],
      slash: null,
      degrees: null,
      label: '',
      notes: spellNotes(sorted, null, pref)
    };
  }

  const { rootPc, tpl } = match;
  const { letter: root, accidental } = spellPitchClass(rootPc, { pref, minorLike: !!tpl.minorLike });
  const needSlash = slashOverride != null || rootPc !== bassPc;
  let slash = null;
  if (needSlash) {
    const slashPc = slashOverride != null ? slashOverride : bassPc;
    const rootLetterIdx = LETTERS.indexOf(root);
    const iv = mod12(slashPc - rootPc);
    const rootKey = `${root}${accidental}${tpl.quality === 'm' ? 'm' : ''}`;
    const preferSharp = pref === 'sharp' || (pref === 'auto' && (accidental === '#' || SHARP_KEYS.has(rootKey)));
    if (tpl.degrees && Object.prototype.hasOwnProperty.call(tpl.degrees, iv)) {
      const spelled = spellMidiFromDegree(60 + slashPc, rootLetterIdx, tpl.degrees[iv], pref, preferSharp);
      slash = { pc: slashPc, root: spelled.letter, accidental: spelled.accidental };
    } else {
      const spelled = spellPitchClass(slashPc, { pref: pref === 'auto' ? (preferSharp ? 'sharp' : 'flat') : pref });
      slash = { pc: slashPc, root: spelled.letter, accidental: spelled.accidental };
    }
  }

  const result = {
    kind: 'chord',
    rootPc,
    root,
    accidental,
    quality: tpl.quality,
    extensions: tpl.extensions.slice(),
    slash,
    degrees: tpl.degrees,
    label: formatPlainLabel(root, accidental, tpl.quality, tpl.extensions, slash)
  };
  result.notes = spellNotes(sorted, result, pref);
  return result;
}
