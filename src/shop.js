// The Dock Tackle Shop (key S or HUD button): buy and equip Rods (cast reach & control),
// Lines (snap tolerance) and Baits/Lures (species attraction & bite speed), plus pay off
// Grandmother's 1,500-coin boat debt once you have saved enough.
import { COLORS, FONT_TITLE, FONT_UI, GOAL, VIEW } from './config.js';
import { BAITS, LINES, RODS, byId } from './gear.js';
import { roundRectPath } from './fishing.js';
import { sfx } from './audio.js';

function drawColumn(ctx, hitboxes, title, items, ownedList, equippedId, coins, x, y, colW, kind) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `800 13px ${FONT_UI}`;
  ctx.fillStyle = COLORS.wood;
  ctx.fillText(title, x + 4, y + 12);

  let cy = y + 30;
  const cardH = kind === 'bait' ? 88 : 114;
  const gap = 10;

  for (const item of items) {
    const owned = ownedList.includes(item.id);
    const equipped = equippedId === item.id;
    const canBuy = !owned && coins >= item.price;

    roundRectPath(ctx, x, cy, colW, cardH, 10);
    ctx.fillStyle = equipped ? '#fff6dd' : COLORS.parchmentDark;
    ctx.fill();
    ctx.strokeStyle = equipped ? COLORS.goldDeep : 'rgba(111, 69, 36, 0.3)';
    ctx.lineWidth = equipped ? 2.2 : 1;
    ctx.stroke();

    // Action button neatly pinned in the top-right corner so descriptions never overlap it.
    const bw = 82;
    const bh = 24;
    const bx = x + colW - bw - 10;
    const by = cy + 10;
    hitboxes.push({ id: `shop:${kind}:${item.id}`, x: bx, y: by, w: bw, h: bh });

    roundRectPath(ctx, bx, by, bw, bh, 6);
    ctx.fillStyle = equipped
      ? '#2f825b'
      : owned
        ? COLORS.wood
        : canBuy
          ? '#c6831c'
          : 'rgba(111, 69, 36, 0.25)';
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = `700 11.5px ${FONT_UI}`;
    ctx.fillStyle = equipped || owned || canBuy ? '#fff9eb' : COLORS.inkSoft;
    const label = equipped ? 'Equipped' : owned ? 'Equip' : `${item.price}g`;
    ctx.fillText(label, bx + bw * 0.5, by + bh * 0.5 + 0.5);

    // Small color swatch icon + item name on the left.
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(x + 17, cy + 22, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `700 13.5px ${FONT_UI}`;
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = 'left';
    ctx.fillText(item.name, x + 28, cy + 22);

    // Concise stat line.
    ctx.font = `600 11.5px ${FONT_UI}`;
    ctx.fillStyle = COLORS.wood;
    const statLine = kind === 'rod'
      ? `Reach ${Math.round((360 + item.castRange - 200) / 20)}m · Control ${Math.round(item.tensionControl * 100)}%`
      : kind === 'line'
        ? `Redline ${Math.round(item.snapThreshold * 100)}% · Hold ${item.snapGrace.toFixed(1)}s`
        : `Depth ${Math.round(item.sinkDepth / 20)}m · Bite ${Math.round(item.biteSpeed * 100)}%`;
    ctx.fillText(statLine, x + 14, cy + 44);

    // Full note wrapped cleanly across 1–2 lines below the stats.
    ctx.font = `11.5px ${FONT_UI}`;
    ctx.fillStyle = COLORS.inkSoft;
    const words = item.note.split(' ');
    let line1 = '';
    let line2 = '';
    for (const word of words) {
      const test = line1 ? `${line1} ${word}` : word;
      if (!line2 && ctx.measureText(test).width <= colW - 28) line1 = test;
      else line2 = line2 ? `${line2} ${word}` : word;
    }
    ctx.fillText(line1, x + 14, cy + 62);
    if (line2 && cardH >= 90) ctx.fillText(line2, x + 14, cy + 78);
    else if (line2) ctx.fillText(line2, x + 14, cy + 76);

    cy += cardH + gap;
  }
}

export function drawShop(ctx, game, hitboxes) {
  const w = 1040;
  const h = 560;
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

  // Header bar.
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `700 30px ${FONT_TITLE}`;
  ctx.fillStyle = COLORS.ink;
  ctx.fillText('Lantern Dock · Bait & Tackle', x + 30, y + 38);

  ctx.font = `600 14px ${FONT_UI}`;
  ctx.fillStyle = COLORS.inkSoft;
  ctx.fillText(`Purse: ${game.coins.toLocaleString()}g  ·  Boat Debt: ${GOAL.debt.toLocaleString()}g`, x + 30, y + 66);

  // Pay debt button in header when affordable!
  const canPay = game.coins >= GOAL.debt;
  const payW = 212;
  const payX = x + w - payW - 122;
  const payY = y + 24;
  hitboxes.push({ id: 'shop:paydebt', x: payX, y: payY, w: payW, h: 36 });
  roundRectPath(ctx, payX, payY, payW, 36, 8);
  ctx.fillStyle = canPay ? '#2b8a57' : 'rgba(111, 69, 36, 0.16)';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = `700 13.5px ${FONT_UI}`;
  ctx.fillStyle = canPay ? '#ffffff' : COLORS.inkSoft;
  ctx.fillText(canPay ? `Pay Boat Debt (${GOAL.debt}g)` : `Need ${GOAL.debt - game.coins}g more`, payX + payW * 0.5, payY + 18.5);

  // Close button.
  const closeX = x + w - 108;
  hitboxes.push({ id: 'panel:close', x: closeX, y: payY, w: 82, h: 36 });
  roundRectPath(ctx, closeX, payY, 82, 36, 8);
  ctx.fillStyle = COLORS.wood;
  ctx.fill();
  ctx.fillStyle = '#fff9ec';
  ctx.fillText('Close [S]', closeX + 41, payY + 18.5);

  // Three columns: Rods, Lines, Baits.
  const colGap = 18;
  const colW = (w - 60 - colGap * 2) / 3;
  const topY = y + 92;
  drawColumn(ctx, hitboxes, 'RODS · Cast Reach & Control', RODS, game.inventory.ownedRods, game.inventory.rod, game.coins, x + 30, topY, colW, 'rod');
  drawColumn(ctx, hitboxes, 'LINES · Snap Resistance', LINES, game.inventory.ownedLines, game.inventory.line, game.coins, x + 30 + colW + colGap, topY, colW, 'line');
  drawColumn(ctx, hitboxes, 'BAITS & LURES · Species & Depth', BAITS, game.inventory.ownedBaits, game.inventory.bait, game.coins, x + 30 + (colW + colGap) * 2, topY, colW, 'bait');

  ctx.restore();
}

/** Handle clicking a buy/equip button in the shop. */
export function handleShopClick(game, kind, id) {
  const map = {
    rod: { list: RODS, owned: 'ownedRods', slot: 'rod' },
    line: { list: LINES, owned: 'ownedLines', slot: 'line' },
    bait: { list: BAITS, owned: 'ownedBaits', slot: 'bait' },
  }[kind];
  if (!map) return false;
  const item = byId(map.list, id);
  const owned = game.inventory[map.owned];

  if (owned.includes(item.id)) {
    game.inventory[map.slot] = item.id;
    sfx.click();
    return true;
  }
  if (game.coins >= item.price) {
    game.coins -= item.price;
    owned.push(item.id);
    game.inventory[map.slot] = item.id;
    sfx.coin(3);
    return true;
  }
  return false;
}
