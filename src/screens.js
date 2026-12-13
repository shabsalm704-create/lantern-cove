// Title, Victory and Game Over screens painted cleanly over the live animated lake.
// On the title screen the sky, sun, hills, boat and shimmering water stay unobstructed so
// the mood reads immediately at full size and when shrunk in a contact sheet.
import { COLORS, DAY, FONT_TITLE, FONT_UI, GOAL, VIEW } from './config.js';
import { SPECIES, SPECIES_BY_ID } from './fish-species.js';
import { drawFish } from './fish-art.js';
import { roundRectPath } from './fishing.js';

export function drawTitleScreen(ctx, game, hitboxes) {
  ctx.save();
  // Warm atmospheric vignette only at the very top so the golden sun, hills and water shine.
  const topShade = ctx.createLinearGradient(0, 0, 0, 230);
  topShade.addColorStop(0, 'rgba(12, 14, 28, 0.55)');
  topShade.addColorStop(1, 'rgba(12, 14, 28, 0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, VIEW.width, 230);

  // Painted crest title in the upper sky (leaving boat, sun and water cleanly visible!).
  const cx = VIEW.width * 0.5 + 70;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Ornamental gold line & small lantern motif above title.
  ctx.strokeStyle = 'rgba(242, 195, 91, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 170, 56);
  ctx.lineTo(cx - 24, 56);
  ctx.moveTo(cx + 24, 56);
  ctx.lineTo(cx + 170, 56);
  ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(cx, 56, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Game Logo with deep warm shadow for crisp contrast at any thumbnail size.
  ctx.font = `700 72px ${FONT_TITLE}`;
  ctx.fillStyle = 'rgba(18, 12, 10, 0.62)';
  ctx.fillText('LANTERN COVE', cx + 3, 114);
  const titleGrad = ctx.createLinearGradient(0, 74, 0, 146);
  titleGrad.addColorStop(0, '#fff7df');
  titleGrad.addColorStop(0.55, '#f6cd74');
  titleGrad.addColorStop(1, '#dc9435');
  ctx.fillStyle = titleGrad;
  ctx.fillText('LANTERN COVE', cx, 110);

  // Tagline naming the stakes clearly with crisp contrast over golden clouds.
  ctx.font = `600 18px ${FONT_UI}`;
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(14, 10, 18, 0.72)';
  ctx.strokeText("Pay off Grandmother's 1,500g boat debt in 5 days — or land the mythical Lantern Koi", cx, 162);
  ctx.fillStyle = '#fff9ec';
  ctx.fillText("Pay off Grandmother's 1,500g boat debt in 5 days — or land the mythical Lantern Koi", cx, 162);

  // Primary "Click to Cast Off" CTA button in the upper-right / center sky.
  const btnW = 264;
  const btnH = 54;
  const btnX = cx - btnW * 0.5;
  const btnY = 194;
  hitboxes.push({ id: 'title:start', x: btnX, y: btnY, w: btnW, h: btnH });

  const pulse = 0.5 + 0.5 * Math.sin(game.time * 3.4);
  ctx.shadowColor = `rgba(242, 195, 91, ${(0.28 + pulse * 0.2).toFixed(3)})`;
  ctx.shadowBlur = 22;
  roundRectPath(ctx, btnX, btnY, btnW, btnH, 12);
  const btnGrad = ctx.createLinearGradient(0, btnY, 0, btnY + btnH);
  btnGrad.addColorStop(0, '#f2c35b');
  btnGrad.addColorStop(1, '#c88422');
  ctx.fillStyle = btnGrad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff3cf';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.font = `800 20px ${FONT_UI}`;
  ctx.fillStyle = '#241609';
  ctx.fillText('Click to Cast Off', cx, btnY + btnH * 0.5 + 1);

  // Slim bottom how-to ribbon anchored neatly at the bottom edge (never blocking mid-water).
  const barH = 54;
  const barY = VIEW.height - barH;
  ctx.fillStyle = 'rgba(10, 14, 24, 0.78)';
  ctx.fillRect(0, barY, VIEW.width, barH);
  ctx.fillStyle = 'rgba(242, 195, 91, 0.3)';
  ctx.fillRect(0, barY, VIEW.width, 1);

  const tips = [
    ['1. CAST', 'Hold Click or Space to cast · Aim with mouse'],
    ['2. READ THE BITE', 'Wait past nibbles · Strike when the float plunges (!)'],
    ['3. FIGHT & UPGRADE', 'Hold to reel, release on red · 1/2/3 Row · S Shop · J Log'],
  ];
  const segW = VIEW.width / 3;
  tips.forEach(([head, body], i) => {
    const tx = i * segW + segW * 0.5;
    ctx.textAlign = 'center';
    ctx.font = `800 12px ${FONT_UI}`;
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(head, tx, barY + 17);
    ctx.font = `500 13px ${FONT_UI}`;
    ctx.fillStyle = COLORS.text;
    ctx.fillText(body, tx, barY + 37);
  });

  ctx.restore();
}

export function drawEndScreen(ctx, game, hitboxes) {
  const won = game.screen === 'win';
  const w = 640;
  const h = 446;
  const x = (VIEW.width - w) * 0.5;
  const y = (VIEW.height - h) * 0.5 + 10;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 18, 0.65)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  roundRectPath(ctx, x, y, w, h, 18);
  ctx.fillStyle = COLORS.parchment;
  ctx.fill();
  ctx.strokeStyle = won ? COLORS.goldDeep : COLORS.wood;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 13px ${FONT_UI}`;
  ctx.fillStyle = won ? '#b47010' : COLORS.red;
  ctx.fillText(won ? 'LANTERN COVE SAVED' : 'FIVE DAYS HAVE PASSED', x + w * 0.5, y + 34);

  ctx.font = `700 36px ${FONT_TITLE}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(
    won
      ? (game.winReason === 'koi' ? 'Legend of the Lantern Koi!' : "Grandmother's Boat Is Yours!")
      : 'The Lantern Goes Dark',
    x + w * 0.5,
    y + 76,
  );

  ctx.font = `500 15px ${FONT_UI}`;
  ctx.fillStyle = COLORS.inkSoft;
  const subtitle = won
    ? (game.winReason === 'koi'
      ? 'Word of the glowing koi sweeps the harbor — the harbormaster tears up the debt.'
      : `Debt paid in full on Day ${game.day} of ${DAY.totalDays}. The skiff stays in the family.`)
    : `You saved ${game.coins.toLocaleString()}g of the ${GOAL.debt.toLocaleString()}g needed. The cove awaits another try.`;
  ctx.fillText(subtitle, x + w * 0.5, y + 114);

  // Showcase either the Lantern Koi (on koi win) or the player's biggest catch.
  const heroSpecies = game.winReason === 'koi'
    ? SPECIES_BY_ID.koi
    : (game.bestCatchOverall?.species ?? SPECIES_BY_ID.perch);
  roundRectPath(ctx, x + 56, y + 138, w - 112, 112, 12);
  ctx.fillStyle = '#152e3f';
  ctx.fill();
  drawFish(ctx, heroSpecies, x + w * 0.5 + 8, y + 194, 210, {
    dir: 1,
    angle: -0.04,
    phase: game.time * 3.5,
  });

  // Stats strip.
  const stats = [
    ['FISH LANDED', String(game.totalCatches)],
    ['SPECIES', `${Object.keys(game.log).length} / ${SPECIES.length}`],
    ['TOTAL EARNED', `${game.totalEarned.toLocaleString()}g`],
    ['BIGGEST CATCH', game.bestCatchOverall ? `${game.bestCatchOverall.weight.toFixed(2)} kg` : '—'],
  ];
  const colW = (w - 92) / 4;
  stats.forEach(([label, val], i) => {
    const bx = x + 46 + i * colW;
    ctx.font = `700 10.5px ${FONT_UI}`;
    ctx.fillStyle = COLORS.inkSoft;
    ctx.fillText(label, bx + colW * 0.5, y + 280);
    ctx.font = `800 20px ${FONT_UI}`;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(val, bx + colW * 0.5, y + 306);
  });

  // Play Again button.
  const btnW = 240;
  const btnH = 44;
  const btnX = x + (w - btnW) * 0.5;
  const btnY = y + h - 68;
  hitboxes.push({ id: 'end:restart', x: btnX, y: btnY, w: btnW, h: btnH });
  roundRectPath(ctx, btnX, btnY, btnW, btnH, 10);
  ctx.fillStyle = won ? '#268250' : COLORS.wood;
  ctx.fill();
  ctx.font = `700 16px ${FONT_UI}`;
  ctx.fillStyle = '#fff9ec';
  ctx.fillText(won ? 'Sail Out Again [Space]' : 'Try Again [Space]', btnX + btnW * 0.5, btnY + btnH * 0.5 + 0.5);

  ctx.restore();
}
