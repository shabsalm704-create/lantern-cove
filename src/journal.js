// The Field Journal / Fish Log (key J or HUD button): a 4x3 illustrated parchment ledger
// of all twelve cove species. Caught species display their full painted art, rarity stars
// and personal best weight; uncaught ones appear as silhouettes with spot & time hints.
import { COLORS, FONT_TITLE, FONT_UI, RARITY_COLORS, VIEW } from './config.js';
import { SPECIES, speciesHint } from './fish-species.js';
import { drawFish } from './fish-art.js';
import { roundRectPath } from './fishing.js';

export function drawJournal(ctx, game, hitboxes) {
  const w = 1060;
  const h = 574;
  const x = (VIEW.width - w) * 0.5;
  const y = (VIEW.height - h) * 0.5 + 16;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 18, 0.62)';
  ctx.fillRect(0, 44, VIEW.width, VIEW.height - 44);

  roundRectPath(ctx, x, y, w, h, 16);
  ctx.fillStyle = COLORS.parchment;
  ctx.fill();
  ctx.strokeStyle = COLORS.wood;
  ctx.lineWidth = 4;
  ctx.stroke();

  const discovered = Object.keys(game.log).length;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `700 30px ${FONT_TITLE}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('Lantern Cove · Field Journal', x + 30, y + 38);

  ctx.font = `600 14px ${FONT_UI}`;
  ctx.fillStyle = COLORS.inkSoft;
  ctx.fillText(`Species Discovered: ${discovered} / ${SPECIES.length}  ·  Total Fish Landed: ${game.totalCatches}`, x + 30, y + 66);

  // Close button.
  const closeX = x + w - 108;
  const closeY = y + 24;
  hitboxes.push({ id: 'panel:close', x: closeX, y: closeY, w: 82, h: 36 });
  roundRectPath(ctx, closeX, closeY, 82, 36, 8);
  ctx.fillStyle = COLORS.wood;
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = `700 13.5px ${FONT_UI}`;
  ctx.fillStyle = '#fff9ec';
  ctx.fillText('Close [J]', closeX + 41, closeY + 18.5);

  // 4 columns x 3 rows grid of species cards.
  const cols = 4;
  const gapX = 14;
  const gapY = 14;
  const cardW = (w - 60 - gapX * (cols - 1)) / cols;
  const cardH = 144;
  const gridX = x + 30;
  const gridY = y + 92;

  SPECIES.forEach((species, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = gridX + col * (cardW + gapX);
    const cy = gridY + row * (cardH + gapY);
    const record = game.log[species.id];

    roundRectPath(ctx, cx, cy, cardW, cardH, 10);
    ctx.fillStyle = record ? '#fff8e6' : COLORS.parchmentDark;
    ctx.fill();
    ctx.strokeStyle = record && species.legendary ? COLORS.goldDeep : 'rgba(111, 69, 36, 0.28)';
    ctx.lineWidth = record && species.legendary ? 2 : 1;
    ctx.stroke();

    // Small backdrop oval for the fish drawing (clipped so legendary halo stays inside the box).
    ctx.save();
    roundRectPath(ctx, cx + 10, cy + 10, cardW - 20, 68, 8);
    ctx.fillStyle = record ? '#1b3949' : 'rgba(58, 39, 22, 0.12)';
    ctx.fill();
    ctx.clip();

    const len = Math.min(138, 88 + species.length[1] * 0.34);
    drawFish(ctx, species, cx + cardW * 0.5 + 4, cy + 44, len, {
      dir: 1,
      phase: record ? game.time * 2.5 + idx : 0.4,
      silhouette: record ? null : 'rgba(58, 39, 22, 0.42)',
    });
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.font = `700 13.5px ${FONT_UI}`;
    ctx.fillStyle = record ? COLORS.ink : COLORS.inkSoft;
    ctx.fillText(record ? species.name : '???', cx + 12, cy + 95);

    // Rarity stars on right.
    ctx.textAlign = 'right';
    ctx.font = `700 12px ${FONT_UI}`;
    ctx.fillStyle = record ? RARITY_COLORS[species.rarity] : 'rgba(110, 85, 54, 0.5)';
    ctx.fillText('★'.repeat(species.rarity), cx + cardW - 12, cy + 95);

    ctx.textAlign = 'left';
    ctx.font = `600 11.5px ${FONT_UI}`;
    ctx.fillStyle = COLORS.inkSoft;
    if (record) {
      ctx.fillText(`Best: ${record.bestWeight.toFixed(2)} kg · ${record.bestLength} cm`, cx + 12, cy + 115);
      ctx.fillStyle = '#996012';
      ctx.fillText(`Caught ×${record.count} · up to ${record.bestValue}g`, cx + 12, cy + 131);
    } else {
      ctx.fillText(speciesHint(species), cx + 12, cy + 117);
      ctx.fillStyle = 'rgba(110, 85, 54, 0.7)';
      ctx.fillText(`Base value ~${species.value}g`, cx + 12, cy + 132);
    }
  });

  ctx.restore();
}
