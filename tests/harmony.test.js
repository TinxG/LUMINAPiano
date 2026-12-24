import assert from 'node:assert/strict';
import test from 'node:test';
import { detectChord } from '../src/harmony/detect.js';
import { computeHarmonyLayout } from '../src/harmony/staff.js';

test('detects triads, inversions, and single notes', () => {
  assert.equal(detectChord([60]).label, 'C');
  assert.equal(detectChord([60, 64, 67]).label, 'C');
  assert.equal(detectChord([57, 60, 64]).label, 'Am');
  assert.equal(detectChord([64, 67, 72]).label, 'C/E');
  assert.equal(detectChord([62, 67, 69]).label, 'Dsus4');
  assert.equal(detectChord([60, 63, 66]).label, 'Cdim');
  assert.equal(detectChord([60, 64, 68]).label, 'Caug');
});

test('detects D7b5 and spells F# and Ab cleanly on the staff', () => {
  // D4 (62), F#4 (66), Ab4 (68), C5 (72)
  const chord = detectChord([62, 66, 68, 72]);
  assert.equal(chord.root, 'D');
  assert.equal(chord.accidental, '');
  assert.equal(chord.quality, '');
  assert.deepEqual(chord.extensions, ['7', 'b5']);
  assert.equal(chord.label, 'D7b5');

  const spelled = chord.notes.map((n) => `${n.letter}${n.accidental}${n.octave}`);
  assert.deepEqual(spelled, ['D4', 'F#4', 'Ab4', 'C5']);
});

test('detects jazz seventh, half-diminished, altered, and extended chords', () => {
  // F#m7b5: F#3 (54), A3 (57), C4 (60), E4 (64)
  const halfDim = detectChord([54, 57, 60, 64]);
  assert.equal(halfDim.label, 'F#m7b5');
  assert.equal(halfDim.root, 'F');
  assert.equal(halfDim.accidental, '#');
  assert.equal(halfDim.quality, 'm');
  assert.deepEqual(halfDim.extensions, ['7', 'b5']);

  // Cmaj9 (omit 5): C3 (48), E4 (64), B4 (71), D5 (74)
  const maj9 = detectChord([48, 64, 71, 74]);
  assert.equal(maj9.label, 'Cmaj9');

  // G7#9 (omit 5): G3 (55), B3 (59), F4 (65), A#4 (70)
  const sharp9 = detectChord([55, 59, 65, 70]);
  assert.equal(sharp9.label, 'G7#9');
  assert.deepEqual(sharp9.extensions, ['7', '#9']);

  // C7 (omit 5): C3 (48), E4 (64), Bb4 (70)
  const dom7 = detectChord([48, 64, 70]);
  assert.equal(dom7.label, 'C7');

  // F/G slash chord: G2 (43), F4 (65), A4 (69), C5 (72)
  const slash = detectChord([43, 65, 69, 72]);
  assert.ok(slash.label === 'F/G' || slash.label === 'G9sus4');
});

test('respects sharp vs flat accidental preference', () => {
  const flatSingle = detectChord([61], { accidental: 'flat' });
  assert.equal(flatSingle.label, 'Db');
  const sharpSingle = detectChord([61], { accidental: 'sharp' });
  assert.equal(sharpSingle.label, 'C#');
});

test('harmony layout anchors Grand Staff left edge and expands only rightward', () => {
  const empty = computeHarmonyLayout({ width: 1280, hitY: 560, scale: 1, x: 0.5, y: 0.1, chordWidth: 0 });
  const short = computeHarmonyLayout({ width: 1280, hitY: 560, scale: 1, x: 0.5, y: 0.1, chordWidth: 45 });
  const wide = computeHarmonyLayout({ width: 1280, hitY: 560, scale: 1, x: 0.5, y: 0.1, chordWidth: 260 });

  assert.equal(empty.boxX, short.boxX);
  assert.equal(empty.boxX, wide.boxX);
  assert.equal(empty.boxY, wide.boxY);
  assert.ok(wide.boxW > short.boxW);
});
