import { rgba, roundRect } from '../util.js';

const CHORD_FONT = '"Segoe UI", "Helvetica Neue", "Noto Sans SC", system-ui, sans-serif';

function drawSharp(ctx, x, y, h) {
  const w = h * 0.56;
  const vx1 = x - w * 0.22;
  const vx2 = x + w * 0.22;
  const slant = h * 0.09;
  const barY1 = y - h * 0.16;
  const barY2 = y + h * 0.16;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.1, h * 0.085);
  ctx.beginPath();
  ctx.moveTo(vx1, y - h * 0.48);
  ctx.lineTo(vx1, y + h * 0.48);
  ctx.moveTo(vx2, y - h * 0.48);
  ctx.lineTo(vx2, y + h * 0.48);
  ctx.stroke();

  ctx.lineWidth = Math.max(1.5, h * 0.16);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, barY1 + slant);
  ctx.lineTo(x + w * 0.5, barY1 - slant);
  ctx.moveTo(x - w * 0.5, barY2 + slant);
  ctx.lineTo(x + w * 0.5, barY2 - slant);
  ctx.stroke();
  ctx.restore();
}

function drawFlat(ctx, x, y, h) {
  const stemX = x - h * 0.14;
  const topY = y - h * 0.62;
  const botY = y + h * 0.28;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.2, h * 0.095);
  ctx.beginPath();
  ctx.moveTo(stemX, topY);
  ctx.lineTo(stemX, botY);
  ctx.stroke();

  ctx.lineWidth = Math.max(1.3, h * 0.115);
  ctx.beginPath();
  ctx.moveTo(stemX, y - h * 0.04);
  ctx.bezierCurveTo(
    stemX + h * 0.34, y - h * 0.22,
    stemX + h * 0.42, y + h * 0.08,
    stemX, botY
  );
  ctx.stroke();
  ctx.restore();
}

function drawAccidentalGlyph(ctx, acc, x, y, h) {
  if (acc === '#') drawSharp(ctx, x, y, h);
  else if (acc === 'b') drawFlat(ctx, x, y, h);
}

function drawBrace(ctx, x, topY, botY) {
  const midY = (topY + botY) / 2;
  const h = botY - topY;
  const w = Math.max(7, h * 0.095);
  ctx.save();
  ctx.lineWidth = Math.max(1.4, h * 0.017);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.55, topY);
  ctx.bezierCurveTo(x - w * 0.55, topY + h * 0.08, x + w * 0.3, midY - h * 0.08, x - w * 0.55, midY);
  ctx.bezierCurveTo(x + w * 0.3, midY + h * 0.08, x - w * 0.55, botY - h * 0.08, x + w * 0.55, botY);
  ctx.stroke();
  ctx.restore();
}

function drawTrebleClef(ctx, cx, trebleBottomY, s) {
  // G4 is 1 space above bottom line E4
  const gY = trebleBottomY - s;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.45, s * 0.19);
  ctx.beginPath();
  // Inner spiral around G4 line
  ctx.moveTo(cx + s * 0.18, gY + s * 0.15);
  ctx.bezierCurveTo(cx - s * 0.45, gY + s * 0.05, cx - s * 0.4, gY - s * 0.85, cx + s * 0.32, gY - s * 0.72);
  ctx.bezierCurveTo(cx + s * 1.05, gY - s * 0.58, cx + s * 0.98, gY + s * 0.98, cx - s * 0.12, gY + s * 0.95);
  ctx.bezierCurveTo(cx - s * 1.15, gY + s * 0.92, cx - s * 1.1, gY - s * 0.9, cx + s * 0.12, gY - s * 2.15);
  // Upper loop rising above F5
  ctx.bezierCurveTo(cx + s * 0.85, gY - s * 2.95, cx + s * 0.7, gY - s * 4.45, cx + s * 0.16, gY - s * 4.45);
  ctx.bezierCurveTo(cx - s * 0.36, gY - s * 4.45, cx - s * 0.42, gY - s * 3.15, cx - s * 0.05, gY - s * 1.45);
  // Descending stem through staff to bottom hook
  ctx.lineTo(cx + s * 0.24, trebleBottomY + s * 1.28);
  ctx.bezierCurveTo(cx + s * 0.32, trebleBottomY + s * 1.82, cx - s * 0.45, trebleBottomY + s * 1.92, cx - s * 0.52, trebleBottomY + s * 1.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx - s * 0.42, trebleBottomY + s * 1.38, Math.max(1.6, s * 0.24), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBassClef(ctx, cx, bassTopY, s) {
  // F3 is 1 space below top line A3
  const fY = bassTopY + s;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.5, s * 0.22);
  ctx.beginPath();
  ctx.arc(cx - s * 0.58, fY, Math.max(2, s * 0.34), 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - s * 0.65, fY - s * 0.1);
  ctx.bezierCurveTo(
    cx - s * 0.65, bassTopY - s * 0.25,
    cx + s * 0.95, bassTopY - s * 0.2,
    cx + s * 0.86, fY + s * 0.4
  );
  ctx.bezierCurveTo(
    cx + s * 0.78, fY + s * 1.55,
    cx - s * 0.15, fY + s * 2.45,
    cx - s * 0.88, fY + s * 2.75
  );
  ctx.stroke();

  const dotR = Math.max(1.5, s * 0.22);
  ctx.beginPath();
  ctx.arc(cx + s * 1.38, fY - s * 0.48, dotR, 0, Math.PI * 2);
  ctx.arc(cx + s * 1.38, fY + s * 0.48, dotR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWholeNote(ctx, x, y, s) {
  const rx = s * 0.74;
  const ry = s * 0.48;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.ellipse(x, y, rx * 0.47, ry * 0.82, -0.38, 0, Math.PI * 2);
  ctx.fill('evenodd');
  ctx.restore();
}

function layoutClefNotes(notes, baseStep, baseY, s, baseX) {
  const items = notes
    .slice()
    .sort((a, b) => a.staffStep - b.staffStep)
    .map((note) => ({
      ...note,
      y: baseY - (note.staffStep - baseStep) * (s * 0.5),
      dx: 0,
      accSlot: -1
    }));

  // Classic second-interval collision offset
  for (let i = 1; i < items.length; i++) {
    if (items[i].staffStep - items[i - 1].staffStep <= 1 && items[i - 1].dx === 0) {
      items[i].dx = s * 1.38;
    }
  }

  // Accidental horizontal stagger (top-down to match engraving order)
  const slots = [];
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (!item.accidental) continue;
    let chosen = 0;
    while (chosen < slots.length) {
      const conflict = slots[chosen].some((step) => Math.abs(step - item.staffStep) < 3.4);
      if (!conflict) break;
      chosen++;
    }
    if (!slots[chosen]) slots[chosen] = [];
    slots[chosen].push(item.staffStep);
    item.accSlot = chosen;
  }

  for (const item of items) {
    item.x = baseX + item.dx;
    if (item.accSlot >= 0) {
      item.accX = baseX - s * (1.35 + item.accSlot * 1.05);
    }
  }
  return items;
}

function drawLedgerLines(ctx, items, minStaffStep, maxStaffStep, baseStep, baseY, s) {
  ctx.save();
  ctx.lineWidth = Math.max(1, s * 0.125);
  ctx.lineCap = 'round';
  const halfLen = s * 1.08;
  for (const item of items) {
    if (item.staffStep < minStaffStep) {
      const start = minStaffStep - 2;
      for (let step = start; step >= item.staffStep; step -= 2) {
        const ly = baseY - (step - baseStep) * (s * 0.5);
        ctx.beginPath();
        ctx.moveTo(item.x - halfLen, ly);
        ctx.lineTo(item.x + halfLen, ly);
        ctx.stroke();
      }
    } else if (item.staffStep > maxStaffStep) {
      const start = maxStaffStep + 2;
      for (let step = start; step <= item.staffStep; step += 2) {
        const ly = baseY - (step - baseStep) * (s * 0.5);
        ctx.beginPath();
        ctx.moveTo(item.x - halfLen, ly);
        ctx.lineTo(item.x + halfLen, ly);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawGrandStaff(ctx, x, y, s, notes, color) {
  const staffW = s * 14.5;
  const trebleTopY = y + s * 2.2;
  const trebleBotY = trebleTopY + s * 4;
  const bassTopY = trebleBotY + s * 3.8;
  const bassBotY = bassTopY + s * 4;

  ctx.save();
  // Staff lines
  ctx.strokeStyle = rgba(color, 0.58);
  ctx.lineWidth = Math.max(1, s * 0.11);
  for (let i = 0; i < 5; i++) {
    const ty = trebleTopY + i * s;
    const by = bassTopY + i * s;
    ctx.beginPath();
    ctx.moveTo(x, ty);
    ctx.lineTo(x + staffW, ty);
    ctx.moveTo(x, by);
    ctx.lineTo(x + staffW, by);
    ctx.stroke();
  }

  // Left & right barlines + brace
  ctx.strokeStyle = rgba(color, 0.78);
  ctx.lineWidth = Math.max(1.2, s * 0.15);
  ctx.beginPath();
  ctx.moveTo(x, trebleTopY);
  ctx.lineTo(x, bassBotY);
  ctx.moveTo(x + staffW, trebleTopY);
  ctx.lineTo(x + staffW, bassBotY);
  ctx.stroke();
  drawBrace(ctx, x - s * 0.65, trebleTopY, bassBotY);

  // Clefs
  ctx.strokeStyle = rgba(color, 0.9);
  ctx.fillStyle = rgba(color, 0.9);
  drawTrebleClef(ctx, x + s * 2.2, trebleBotY, s);
  drawBassClef(ctx, x + s * 2.15, bassTopY, s);

  // Notes split at Middle C (MIDI 60)
  const trebleRaw = [];
  const bassRaw = [];
  for (const note of notes || []) {
    if (note.midi >= 60) trebleRaw.push(note);
    else bassRaw.push(note);
  }

  const noteCenterX = x + s * 9.1;
  const trebleItems = layoutClefNotes(trebleRaw, 30, trebleBotY, s, noteCenterX);
  const bassItems = layoutClefNotes(bassRaw, 18, bassBotY, s, noteCenterX);

  // Ledger lines
  ctx.strokeStyle = rgba(color, 0.72);
  drawLedgerLines(ctx, trebleItems, 30, 38, 30, trebleBotY, s);
  drawLedgerLines(ctx, bassItems, 18, 26, 18, bassBotY, s);

  // Whole noteheads & accidentals
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  for (const item of [...trebleItems, ...bassItems]) {
    drawWholeNote(ctx, item.x, item.y, s);
    if (item.accidental) {
      drawAccidentalGlyph(ctx, item.accidental, item.accX, item.y, s * 1.95);
    }
  }

  ctx.restore();
  return {
    width: staffW,
    height: bassBotY - y + s * 2.2,
    centerY: (trebleTopY + bassBotY) / 2
  };
}

function tokenizeExtension(token) {
  // Split accidental prefix (# or b) from text so accidentals render as crisp vector glyphs
  if (token.startsWith('b') && token.length > 1) return { acc: 'b', text: token.slice(1) };
  if (token.startsWith('#') && token.length > 1) return { acc: '#', text: token.slice(1) };
  return { acc: '', text: token };
}

function measureToken(ctx, token, fontSize) {
  const { acc, text } = tokenizeExtension(token);
  ctx.font = `700 ${fontSize}px ${CHORD_FONT}`;
  const textW = ctx.measureText(text).width;
  const accW = acc ? fontSize * 0.56 : 0;
  return { acc, text, accW, textW, width: accW + textW };
}

function drawToken(ctx, measured, x, y, fontSize) {
  let cursor = x;
  if (measured.acc) {
    drawAccidentalGlyph(ctx, measured.acc, cursor + measured.accW * 0.48, y - fontSize * 0.34, fontSize * 0.92);
    cursor += measured.accW;
  }
  ctx.font = `700 ${fontSize}px ${CHORD_FONT}`;
  ctx.fillText(measured.text, cursor, y);
  return cursor + measured.textW;
}

function measureChordSymbol(ctx, chord, rootSize) {
  if (!chord || !chord.root) return { width: 0 };
  const qualSize = rootSize * (chord.quality === 'maj' ? 0.44 : 0.54);
  const extSize = rootSize * 0.42;
  const wordExtSize = rootSize * 0.33;
  const slashSize = rootSize * 0.54;

  let w = 0;
  ctx.font = `700 ${rootSize}px ${CHORD_FONT}`;
  const rootW = ctx.measureText(chord.root).width;
  w += rootW;

  const rootAccW = chord.accidental ? rootSize * 0.34 : 0;
  if (rootAccW) w += rootAccW;

  let qualW = 0;
  if (chord.quality) {
    ctx.font = `600 ${qualSize}px ${CHORD_FONT}`;
    qualW = ctx.measureText(chord.quality).width;
    w += qualW + rootSize * 0.03;
  }

  // Extensions (superscripts)
  const exts = chord.extensions || [];
  let extTotalW = 0;
  const extParts = [];
  if (exts.length) {
    // Stack 2 alterations after base 7/9/13 (e.g. 7 + b5 + b9 -> 7 then stacked b9/b5)
    const stacked = exts.length >= 3 && (exts[1].startsWith('b') || exts[1].startsWith('#'));
    if (stacked) {
      const baseM = measureToken(ctx, exts[0], extSize);
      const smallSize = rootSize * 0.31;
      const topM = measureToken(ctx, exts[2], smallSize);
      const botM = measureToken(ctx, exts[1], smallSize);
      const stackW = Math.max(topM.width, botM.width);
      extTotalW = baseM.width + rootSize * 0.06 + stackW;
      extParts.push({ kind: 'stacked', baseM, topM, botM, smallSize, stackW });
    } else {
      for (let i = 0; i < exts.length; i++) {
        const tok = exts[i];
        const isWord = /^(sus|add|maj)/i.test(tok);
        const sz = isWord ? wordExtSize : extSize;
        const m = measureToken(ctx, tok, sz);
        extParts.push({ kind: 'inline', m, sz });
        extTotalW += m.width + (i > 0 ? rootSize * 0.04 : 0);
      }
    }
    w += rootSize * 0.04 + extTotalW;
  }

  let slashW = 0;
  let slashBassW = 0;
  let slashAccW = 0;
  if (chord.slash) {
    ctx.font = `600 ${slashSize}px ${CHORD_FONT}`;
    slashW = ctx.measureText('/').width + rootSize * 0.06;
    slashBassW = ctx.measureText(chord.slash.root).width;
    slashAccW = chord.slash.accidental ? slashSize * 0.42 : 0;
    w += rootSize * 0.06 + slashW + slashBassW + slashAccW;
  }

  return {
    width: w,
    rootSize,
    qualSize,
    extSize,
    slashSize,
    rootW,
    rootAccW,
    qualW,
    extParts,
    slashW,
    slashBassW,
    slashAccW
  };
}

function drawChordSymbol(ctx, chord, x, baselineY, rootSize, color, alpha = 1) {
  const m = measureChordSymbol(ctx, chord, rootSize);
  if (!m.width) return 0;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  let cursor = x;

  // Root letter
  ctx.font = `700 ${m.rootSize}px ${CHORD_FONT}`;
  ctx.fillText(chord.root, cursor, baselineY);
  cursor += m.rootW;

  // Root accidental raised upper-right (Chordie style)
  if (chord.accidental) {
    drawAccidentalGlyph(
      ctx,
      chord.accidental,
      cursor + m.rootAccW * 0.45,
      baselineY - m.rootSize * 0.48,
      m.rootSize * 0.48
    );
    cursor += m.rootAccW;
  }

  // Quality (m / dim / aug / maj)
  if (chord.quality) {
    cursor += m.rootSize * 0.02;
    ctx.font = `600 ${m.qualSize}px ${CHORD_FONT}`;
    const qY = chord.quality === 'maj' ? baselineY - m.rootSize * 0.14 : baselineY;
    ctx.fillText(chord.quality, cursor, qY);
    cursor += m.qualW;
  }

  // Superscript extensions & alterations (e.g. D7b5 -> D + 7♭5 superscript)
  if (m.extParts.length) {
    cursor += m.rootSize * 0.04;
    const supY = baselineY - m.rootSize * 0.34;
    for (let i = 0; i < m.extParts.length; i++) {
      const part = m.extParts[i];
      if (part.kind === 'stacked') {
        cursor = drawToken(ctx, part.baseM, cursor, supY, m.extSize);
        cursor += m.rootSize * 0.06;
        drawToken(ctx, part.topM, cursor, baselineY - m.rootSize * 0.56, part.smallSize);
        drawToken(ctx, part.botM, cursor, baselineY - m.rootSize * 0.22, part.smallSize);
        cursor += part.stackW;
      } else {
        if (i > 0) cursor += m.rootSize * 0.04;
        cursor = drawToken(ctx, part.m, cursor, supY, part.sz);
      }
    }
  }

  // Slash bass (/E, /A♭) slightly subscripted
  if (chord.slash) {
    cursor += m.rootSize * 0.06;
    const bassY = baselineY + m.rootSize * 0.08;
    ctx.save();
    ctx.globalAlpha *= 0.72;
    ctx.font = `500 ${m.slashSize * 1.06}px ${CHORD_FONT}`;
    ctx.fillText('/', cursor, bassY);
    ctx.restore();
    cursor += m.slashW;

    ctx.font = `600 ${m.slashSize}px ${CHORD_FONT}`;
    ctx.fillText(chord.slash.root, cursor, bassY);
    cursor += m.slashBassW;

    if (chord.slash.accidental) {
      drawAccidentalGlyph(
        ctx,
        chord.slash.accidental,
        cursor + m.slashAccW * 0.45,
        bassY - m.slashSize * 0.44,
        m.slashSize * 0.52
      );
      cursor += m.slashAccW;
    }
  }

  ctx.restore();
  return m.width;
}

export function computeHarmonyLayout({ width, hitY, scale = 1, x = 0.5, y = 0.08, chordWidth = 0 }) {
  const baseScale = Math.min(scale, Math.max(0.55, hitY / 380), Math.max(0.6, width / 960));
  const s = 8.4 * baseScale;
  const staffW = s * 14.5;
  const staffH = s * 16.2;
  const rootSize = 54 * baseScale;
  const padX = 22 * baseScale;
  const padY = 14 * baseScale;
  const gap = 24 * baseScale;
  const minChordSlot = 128 * baseScale;
  const anchorBoxW = padX * 2 + staffW + gap + minChordSlot;
  const boxH = padY * 2 + staffH;

  const margin = Math.max(10, Math.min(20, width * 0.015));
  const availW = Math.max(0, width - anchorBoxW - margin * 2);
  const availH = Math.max(0, hitY - boxH - margin * 2);
  const normX = Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0.5));
  const normY = Math.max(0, Math.min(1, Number.isFinite(y) ? y : 0.08));
  // Anchor left edge strictly to fixed anchorBoxW so the Grand Staff never shifts when chords widen
  const boxX = Math.round(margin + normX * availW);
  const boxY = Math.round(margin + normY * availH);

  const maxBoxW = Math.max(anchorBoxW, width - margin - boxX);
  const desiredBoxW = padX * 2 + staffW + gap + Math.max(minChordSlot, chordWidth + 10 * baseScale);
  const boxW = Math.min(maxBoxW, desiredBoxW);
  const maxChordW = Math.max(40 * baseScale, boxW - padX * 2 - staffW - gap - 8 * baseScale);

  return {
    baseScale,
    s,
    staffW,
    staffH,
    rootSize,
    padX,
    padY,
    gap,
    boxX,
    boxY,
    boxW,
    boxH,
    maxChordW,
    margin,
    availW,
    availH
  };
}

export function drawHarmonyOverlay(ctx, {
  width,
  hitY,
  color,
  opacity = 0.9,
  scale = 1,
  x = 0.5,
  y = 0.08,
  backdrop = true,
  hovered = false,
  dragging = false,
  notes = [],
  chord = null,
  chordAlpha = 1
}) {
  if (opacity <= 0.01 || width < 320 || hitY < 140) return null;

  const probeScale = Math.min(scale, Math.max(0.55, hitY / 380), Math.max(0.6, width / 960));
  const measuredChord = chord && chord.root ? measureChordSymbol(ctx, chord, 54 * probeScale) : { width: 0 };
  const layout = computeHarmonyLayout({ width, hitY, scale, x, y, chordWidth: measuredChord.width });
  const { baseScale, s, rootSize, padX, padY, gap, boxX, boxY, boxW, boxH, maxChordW } = layout;

  ctx.save();
  ctx.globalAlpha = opacity;

  if (backdrop) {
    ctx.fillStyle = dragging ? 'rgba(10, 14, 24, 0.72)' : 'rgba(7, 10, 18, 0.56)';
    if (roundRect(ctx, boxX, boxY, boxW, boxH, 16 * baseScale)) {
      ctx.fill();
      ctx.strokeStyle = rgba(color, dragging ? 0.78 : (hovered ? 0.5 : 0.24));
      ctx.lineWidth = dragging ? 1.5 : 1;
      ctx.stroke();
    }
  } else if (hovered || dragging) {
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = rgba(color, dragging ? 0.75 : 0.45);
    ctx.lineWidth = 1.2;
    if (roundRect(ctx, boxX, boxY, boxW, boxH, 16 * baseScale)) ctx.stroke();
    ctx.restore();
  }

  const staffX = boxX + padX + s * 0.9;
  const staffY = boxY + padY;
  const staffMetrics = drawGrandStaff(ctx, staffX, staffY, s, notes, color);

  // Subtle vertical divider between staff and chord display
  const divX = staffX + staffMetrics.width + gap * 0.52;
  ctx.strokeStyle = rgba(color, 0.18);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(divX, boxY + padY + s * 1.4);
  ctx.lineTo(divX, boxY + boxH - padY - s * 1.4);
  ctx.stroke();

  if (chord && chord.root && chordAlpha > 0.01) {
    const chordX = staffX + staffMetrics.width + gap;
    const fitScale = measuredChord.width > maxChordW ? maxChordW / measuredChord.width : 1;
    const drawSize = rootSize * fitScale;
    const baselineY = staffMetrics.centerY + drawSize * 0.33;
    ctx.save();
    ctx.shadowColor = rgba(color, 0.34);
    ctx.shadowBlur = 12 * baseScale;
    drawChordSymbol(ctx, chord, chordX, baselineY, drawSize, color, chordAlpha);
    ctx.restore();
  }

  ctx.restore();
  return {
    x: boxX,
    y: boxY,
    w: boxW,
    h: boxH,
    margin: layout.margin,
    availW: layout.availW,
    availH: layout.availH
  };
}
