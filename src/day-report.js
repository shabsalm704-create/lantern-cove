// End-of-day Report Ledger: tallies every catch of the day with miniature painted fish,
// weights and coin values, highlights the day's best catch, tracks progress toward
// Grandmother's 1,500-coin boat debt, and offers shop access before the next morning.
import { COLORS, DAY, FONT_TITLE, FONT_UI, GOAL, RARITY_COLORS, VIEW } from './config.js';
import { clamp } from './rng.js';
import { formatClock } from './clock.js';
import { SPECIES } from './fish-species.js';
import { drawFish } from './fish-art.js';
import { roundRectPath } from './fishing.js';

export function drawDayReport(ctx, game, hitboxes) {
  const w = 1040;
  const h = 566;
  const x = (VIEW.width - w) * 0.5;
  const y = (VIEW.height - h) * 0.5 + 16;

  const dayCoins = game.dayCatches.reduce((sum, c) => sum + c.value, 0);
  const dayWeight = game.dayCatches.reduce((sum, c) => sum + c.weight, 0);
  const bestToday = game.dayCatches.reduce((best, c) => (!best || c.value > best.value ? c : best), null);
  const discovered = Object.keys(game.log).length;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 18, 0.58)';
  ctx.fillRect(0, 44, VIEW.width, VIEW.height - 44);

  // Parchment ledger book.
  ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  roundRectPath(ctx, x, y, w, h, 16);
  ctx.fillStyle = COLORS.parchment;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = COLORS.wood;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Header strip.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `700 32px ${FONT_TITLE}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(`Day ${game.day} Report · Evening Ledger`, x + 32, y + 40);

  ctx.font = `600 14px ${FONT_UI}`;
  ctx.fillStyle = COLORS.inkSoft;
  const daysLeft = Math.max(0, DAY.totalDays - game.day);
  ctx.fillText(
    daysLeft > 0
      ? `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} remaining to settle Grandmother's boat debt`
      : 'Final night at Lantern Cove',
    x + 32,
    y + 70,
  );

  // Big day-worth summary pill in top right.
  const sumW = 240;
  const sumX = x + w - sumW - 32;
  roundRectPath(ctx, sumX, y + 20, sumW, 56, 10);
  ctx.fillStyle = '#2c2015';
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `700 11px ${FONT_UI}`;
  ctx.fillStyle = COLORS.gold;
  ctx.fillText("DAY'S WORTH", sumX + sumW * 0.5, y + 36);
  ctx.font = `800 24px ${FONT_UI}`;
  ctx.fillStyle = '#fff6de';
  ctx.fillText(`+${dayCoins.toLocaleString()} g`, sumX + sumW * 0.5, y + 58);

  // Divider line.
  ctx.fillStyle = 'rgba(111, 69, 36, 0.25)';
  ctx.fillRect(x + 32, y + 92, w - 64, 1.5);

  // LEFT COLUMN: Catch table for today.
  const leftX = x + 32;
  const leftY = y + 108;
  const leftW = 588;
  const leftH = 382;

  roundRectPath(ctx, leftX, leftY, leftW, leftH, 12);
  ctx.fillStyle = COLORS.parchmentDark;
  ctx.fill();
  ctx.strokeStyle = 'rgba(111, 69, 36, 0.26)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `800 12.5px ${FONT_UI}`;
  ctx.fillStyle = COLORS.wood;
  ctx.fillText(`TODAY'S CATCHES (${game.dayCatches.length})`, leftX + 16, leftY + 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Total Weight: ${dayWeight.toFixed(2)} kg`, leftX + leftW - 16, leftY + 20);

  if (game.dayCatches.length === 0) {
    ctx.textAlign = 'center';
    ctx.font = `italic 17px ${FONT_TITLE}`;
    ctx.fillStyle = COLORS.inkSoft;
    ctx.fillText('An empty creel today — try casting deeper or switching baits.', leftX + leftW * 0.5, leftY + 180);
  } else {
    // Show up to 7 most notable/recent rows cleanly so nothing ever clips.
    const shown = game.dayCatches.slice(0, 7);
    const rowH = 44;
    shown.forEach((c, i) => {
      const ry = leftY + 38 + i * (rowH + 4);
      roundRectPath(ctx, leftX + 12, ry, leftW - 24, rowH, 8);
      ctx.fillStyle = i % 2 === 0 ? '#fff9ea' : '#f7edd4';
      ctx.fill();

      // Mini dark oval + miniature painted fish!
      roundRectPath(ctx, leftX + 20, ry + 5, 76, 34, 6);
      ctx.fillStyle = '#1b3a4b';
      ctx.fill();
      drawFish(ctx, c.species, leftX + 58, ry + 22, 54, { dir: 1, phase: i * 0.9 });

      // Name + NEW badge.
      ctx.textAlign = 'left';
      ctx.font = `700 14.5px ${FONT_UI}`;
      ctx.fillStyle = COLORS.ink;
      ctx.fillText(c.species.name, leftX + 108, ry + 15);

      ctx.font = `600 11.5px ${FONT_UI}`;
      ctx.fillStyle = COLORS.inkSoft;
      ctx.fillText(`${c.spotName} · ${formatClock(c.hour)}  ${'★'.repeat(c.species.rarity)}`, leftX + 108, ry + 32);

      // Weight & length.
      ctx.textAlign = 'right';
      ctx.font = `700 13.5px ${FONT_UI}`;
      ctx.fillStyle = COLORS.ink;
      ctx.fillText(`${c.weight.toFixed(2)} kg · ${c.length} cm`, leftX + leftW - 98, ry + 22);

      // Coin payout.
      ctx.font = `800 15.5px ${FONT_UI}`;
      ctx.fillStyle = '#a86710';
      ctx.fillText(`+${c.value}g`, leftX + leftW - 22, ry + 22);
    });
    if (game.dayCatches.length > 7) {
      ctx.textAlign = 'center';
      ctx.font = `600 12px ${FONT_UI}`;
      ctx.fillStyle = COLORS.inkSoft;
      ctx.fillText(`+ ${game.dayCatches.length - 7} more catches tallied in total`, leftX + leftW * 0.5, leftY + leftH - 12);
    }
  }

  // RIGHT COLUMN: Best Catch of the Day + Boat Debt Tracker + Journal Summary.
  const rightX = leftX + leftW + 20;
  const rightW = w - 64 - leftW - 20;

  // Best catch card.
  roundRectPath(ctx, rightX, leftY, rightW, 188, 12);
  ctx.fillStyle = '#fff9eb';
  ctx.fill();
  ctx.strokeStyle = COLORS.goldDeep;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `800 12px ${FONT_UI}`;
  ctx.fillStyle = COLORS.goldDeep;
  ctx.fillText('BEST CATCH OF THE DAY', rightX + 16, leftY + 20);

  if (bestToday) {
    roundRectPath(ctx, rightX + 16, leftY + 34, rightW - 32, 92, 9);
    ctx.fillStyle = '#183747';
    ctx.fill();
    drawFish(ctx, bestToday.species, rightX + rightW * 0.5 + 6, leftY + 80, 170, {
      dir: 1,
      angle: -0.04,
      phase: game.time * 3.2,
    });
    ctx.textAlign = 'left';
    ctx.font = `700 17px ${FONT_TITLE}`;
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(bestToday.species.name, rightX + 16, leftY + 146);
    ctx.font = `700 13.5px ${FONT_UI}`;
    ctx.fillStyle = RARITY_COLORS[bestToday.species.rarity];
    ctx.textAlign = 'right';
    ctx.fillText(`+${bestToday.value}g`, rightX + rightW - 16, leftY + 146);
    ctx.textAlign = 'left';
    ctx.font = `600 12.5px ${FONT_UI}`;
    ctx.fillStyle = COLORS.inkSoft;
    ctx.fillText(`${bestToday.weight.toFixed(2)} kg · ${bestToday.length} cm · ${bestToday.spotName}`, rightX + 16, leftY + 169);
  } else {
    ctx.textAlign = 'center';
    ctx.font = `italic 15px ${FONT_TITLE}`;
    ctx.fillStyle = COLORS.inkSoft;
    ctx.fillText('No catches recorded today', rightX + rightW * 0.5, leftY + 104);
  }

  // Boat Debt & Running Total box.
  const debtY = leftY + 204;
  roundRectPath(ctx, rightX, debtY, rightW, 178, 12);
  ctx.fillStyle = COLORS.parchmentDark;
  ctx.fill();
  ctx.strokeStyle = 'rgba(111, 69, 36, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `800 12px ${FONT_UI}`;
  ctx.fillStyle = COLORS.wood;
  ctx.fillText("GRANDMOTHER'S BOAT DEBT", rightX + 16, debtY + 22);

  ctx.font = `800 24px ${FONT_UI}`;
  ctx.fillStyle = game.coins >= GOAL.debt ? '#23784c' : COLORS.ink;
  ctx.fillText(`${game.coins.toLocaleString()} / ${GOAL.debt.toLocaleString()} g`, rightX + 16, debtY + 54);

  // Progress bar.
  const barX = rightX + 16;
  const barY = debtY + 76;
  const barW = rightW - 32;
  roundRectPath(ctx, barX, barY, barW, 14, 7);
  ctx.fillStyle = 'rgba(58, 39, 22, 0.16)';
  ctx.fill();
  const frac = clamp(game.coins / GOAL.debt, 0, 1);
  if (frac > 0) {
    roundRectPath(ctx, barX, barY, Math.max(12, barW * frac), 14, 7);
    ctx.fillStyle = frac >= 1 ? '#2e8d59' : COLORS.goldDeep;
    ctx.fill();
  }

  ctx.font = `600 12.5px ${FONT_UI}`;
  ctx.fillStyle = COLORS.inkSoft;
  ctx.fillText(`Lifetime Earnings: ${game.totalEarned.toLocaleString()} g`, rightX + 16, debtY + 114);
  ctx.fillText(`Field Journal: ${discovered} / ${SPECIES.length} species logged`, rightX + 16, debtY + 136);
  ctx.fillText(`Total Landed: ${game.totalCatches} fish`, rightX + 16, debtY + 158);

  // Bottom action buttons.
  const btnY = y + h - 56;
  const canPay = game.coins >= GOAL.debt;

  // Dock Shop button.
  hitboxes.push({ id: 'open:shop', x: leftX, y: btnY, w: 196, h: 40 });
  roundRectPath(ctx, leftX, btnY, 196, 40, 9);
  ctx.fillStyle = COLORS.woodLight;
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = `700 14px ${FONT_UI}`;
  ctx.fillStyle = '#fff9ec';
  ctx.fillText('Visit Tackle Shop [S]', leftX + 98, btnY + 20.5);

  // Field Journal button.
  hitboxes.push({ id: 'open:journal', x: leftX + 210, y: btnY, w: 174, h: 40 });
  roundRectPath(ctx, leftX + 210, btnY, 174, 40, 9);
  ctx.fillStyle = COLORS.woodLight;
  ctx.fill();
  ctx.fillStyle = '#fff9ec';
  ctx.fillText('Field Journal [J]', leftX + 297, btnY + 20.5);

  // Primary CTA on right: Pay Debt or Start Next Day.
  const nextW = 280;
  const nextX = x + w - nextW - 32;
  hitboxes.push({ id: canPay ? 'shop:paydebt' : 'report:next', x: nextX, y: btnY, w: nextW, h: 40 });
  roundRectPath(ctx, nextX, btnY, nextW, 40, 9);
  ctx.fillStyle = canPay ? '#268250' : COLORS.wood;
  ctx.fill();
  ctx.font = `700 15px ${FONT_UI}`;
  ctx.fillStyle = '#fff9ec';
  const nextLabel = canPay
    ? `Pay ${GOAL.debt.toLocaleString()}g Debt & Win!`
    : game.day < DAY.totalDays
      ? `Set Out for Day ${game.day + 1} [Space]`
      : 'Finish Final Day [Space]';
  ctx.fillText(nextLabel, nextX + nextW * 0.5, btnY + 20.5);

  ctx.restore();
}
