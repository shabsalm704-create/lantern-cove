// The Catch Card overlay when a fish is landed: a framed parchment ledger card displaying
// the freshly caught fish portrait (drawn live with fish-art.js), species name, rarity stars,
// weight, length, coin payout, NEW!/RECORD! badge, and flavor note.
import { COLORS, FONT_TITLE, FONT_UI, RARITY_COLORS, RARITY_NAMES, VIEW } from './config.js';
import { drawFish } from './fish-art.js';
import { roundRectPath } from './fishing.js';

export function drawCatchCard(ctx, game, hitboxes) {
  const item = game.lastCatch;
  if (!item) return;

  const w = 520;
  const h = 410;
  const x = (VIEW.width - w) * 0.5;
  const y = (VIEW.height - h) * 0.5 + 14;

  ctx.save();
  // Subtle dimming behind the card so the painted lake & boat remain visible around it!
  ctx.fillStyle = 'rgba(8, 10, 18, 0.42)';
  ctx.fillRect(0, 44, VIEW.width, VIEW.height - 44);

  // Drop shadow & parchment body.
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  roundRectPath(ctx, x, y, w, h, 16);
  ctx.fillStyle = COLORS.parchment;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Carved wood outer border & inner hairline frame.
  ctx.strokeStyle = COLORS.wood;
  ctx.lineWidth = 4;
  ctx.stroke();
  roundRectPath(ctx, x + 10, y + 10, w - 20, h - 20, 10);
  ctx.strokeStyle = 'rgba(111, 69, 36, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Header ribbon: NEW! / RECORD! badge + Rarity stars.
  const rColor = RARITY_COLORS[item.species.rarity];
  if (item.isNew || item.isRecord || item.species.legendary) {
    const badge = item.species.legendary ? 'LEGENDARY!' : item.isNew ? 'NEW SPECIES!' : 'NEW RECORD!';
    const bw = item.species.legendary ? 136 : 124;
    roundRectPath(ctx, x + 26, y + 22, bw, 26, 13);
    ctx.fillStyle = item.species.legendary ? '#d88814' : item.isNew ? '#c94a36' : '#2e8768';
    ctx.fill();
    ctx.fillStyle = '#fff8ea';
    ctx.font = `800 12px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, x + 26 + bw * 0.5, y + 35.5);
  }

  // Rarity stars on top-right.
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = `700 15px ${FONT_UI}`;
  ctx.fillStyle = rColor;
  const stars = '★'.repeat(item.species.rarity) + '☆'.repeat(5 - item.species.rarity);
  ctx.fillText(`${RARITY_NAMES[item.species.rarity]}  ${stars}`, x + w - 26, y + 35);

  // Species title.
  ctx.textAlign = 'center';
  ctx.font = `700 32px ${FONT_TITLE}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(item.species.name, x + w * 0.5, y + 76);

  // Portrait stage (deep lake medallion behind the illustrated fish).
  const px = x + 36;
  const py = y + 102;
  const pw = w - 72;
  const ph = 148;
  roundRectPath(ctx, px, py, pw, ph, 12);
  const stageGrad = ctx.createRadialGradient(px + pw * 0.5, py + ph * 0.48, 12, px + pw * 0.5, py + ph * 0.5, pw * 0.6);
  stageGrad.addColorStop(0, item.species.legendary ? '#2c3658' : '#254a5c');
  stageGrad.addColorStop(1, '#102230');
  ctx.fillStyle = stageGrad;
  ctx.fill();
  // Celebratory radial sun-rays inside the dark medallion behind the landed fish.
  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, 12);
  ctx.clip();
  ctx.translate(px + pw * 0.5, py + ph * 0.52);
  ctx.fillStyle = item.species.legendary ? 'rgba(255, 208, 102, 0.14)' : 'rgba(242, 210, 145, 0.07)';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + game.time * 0.15;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, pw * 0.65, a, a + 0.12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  roundRectPath(ctx, px, py, pw, ph, 12);
  ctx.strokeStyle = COLORS.woodLight;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw the fish large and vivid in the center of the medallion.
  const portraitLen = Math.min(275, Math.max(170, 145 + item.length * 1.15));
  drawFish(ctx, item.species, px + pw * 0.5 + 8, py + ph * 0.52, portraitLen, {
    dir: 1,
    angle: -0.05,
    phase: game.time * 4.5,
  });

  // Three clean stat boxes: Weight, Length, Value.
  const boxY = y + 266;
  const boxW = (w - 72 - 20) / 3;
  const boxH = 56;
  const stats = [
    { label: 'WEIGHT', value: `${item.weight.toFixed(2)} kg`, color: COLORS.ink },
    { label: 'LENGTH', value: `${item.length} cm`, color: COLORS.ink },
    { label: 'VALUE', value: `+${item.value} g`, color: '#a86910' },
  ];
  stats.forEach((st, idx) => {
    const bx = x + 36 + idx * (boxW + 10);
    roundRectPath(ctx, bx, boxY, boxW, boxH, 8);
    ctx.fillStyle = COLORS.parchmentDark;
    ctx.fill();
    ctx.strokeStyle = 'rgba(111, 69, 36, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `700 10.5px ${FONT_UI}`;
    ctx.fillStyle = COLORS.inkSoft;
    ctx.fillText(st.label, bx + boxW * 0.5, boxY + 16);
    ctx.font = `800 20px ${FONT_UI}`;
    ctx.fillStyle = st.color;
    ctx.fillText(st.value, bx + boxW * 0.5, boxY + 39);
  });

  // Naturalist note.
  ctx.textAlign = 'center';
  ctx.font = `italic 13.5px ${FONT_TITLE}`;
  ctx.fillStyle = COLORS.inkSoft;
  ctx.fillText(item.species.note, x + w * 0.5, y + 340);

  // Action button: Keep Catch (or Claim Legendary Victory if Lantern Koi!).
  const btnW = 240;
  const btnH = 38;
  const btnX = x + (w - btnW) * 0.5;
  const btnY = y + h - 54;
  hitboxes.push({ id: 'catch:close', x: btnX, y: btnY, w: btnW, h: btnH });
  roundRectPath(ctx, btnX, btnY, btnW, btnH, 9);
  ctx.fillStyle = item.species.legendary ? '#c97e14' : COLORS.wood;
  ctx.fill();
  ctx.fillStyle = '#fff9ec';
  ctx.font = `700 14.5px ${FONT_UI}`;
  ctx.fillText(
    item.species.legendary ? 'Claim the Lantern Koi! [Space]' : 'Keep in Creel [Click / Space]',
    btnX + btnW * 0.5,
    btnY + btnH * 0.5 + 0.5,
  );

  ctx.restore();
}
