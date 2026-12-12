import { formatDeliveryFee, formatLps, type DeliveryOrder, type Product } from '../data/catalog';

export interface InvoiceLineItem {
  quantity: number;
  name: string;
  unitPrice: number | null;
  lineTotal: number | null;
}

export function resolveOrderInvoiceLines(
  order: DeliveryOrder,
  products: Product[],
): InvoiceLineItem[] {
  const productById = new Map(products.map((p) => [p.id, p]));
  const resolved: InvoiceLineItem[] = [];

  if (order.itemIds.length > 0 && order.itemIds.length === order.itemQuantities.length) {
    for (let i = 0; i < order.itemIds.length; i += 1) {
      const id = order.itemIds[i];
      const qty = Math.max(1, order.itemQuantities[i] || 1);
      const found = productById.get(id);
      if (found) {
        resolved.push({
          quantity: qty,
          name: found.name,
          unitPrice: found.price,
          lineTotal: Math.round(found.price * qty * 100) / 100,
        });
      }
    }
  }

  // Fallback: parse itemsSummary ("2x Soda, 1x Pan") if any product IDs were removed
  if (resolved.length === 0 && order.itemsSummary.trim().length > 0) {
    const parts = order.itemsSummary
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const part of parts) {
      const match = /^(\d+)\s*x\s+(.+)$/i.exec(part);
      if (match) {
        resolved.push({
          quantity: Math.max(1, Number(match[1]) || 1),
          name: match[2].trim(),
          unitPrice: null,
          lineTotal: null,
        });
      } else {
        resolved.push({
          quantity: 1,
          name: part,
          unitPrice: null,
          lineTotal: null,
        });
      }
    }
  }

  return resolved;
}

function formatInvoiceDateTime(ms: number): string {
  return new Date(ms).toLocaleString('es-HN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusLabel(status: DeliveryOrder['status']): string {
  if (status === 'entregado') return 'ENTREGADO';
  if (status === 'cancelado') return 'CANCELADO';
  return 'PENDIENTE DE ENTREGA';
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const result: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      result.push(current);
      current = words[i];
      if (result.length >= maxLines - 1) {
        // Combine remaining words into last line and truncate cleanly if needed
        const rest = [current, ...words.slice(i + 1)].join(' ');
        let trimmed = rest;
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        result.push(trimmed === rest ? trimmed : `${trimmed}...`);
        return result;
      }
    }
  }
  result.push(current);
  return result;
}

/**
 * Generates a crisp, high-resolution PNG invoice card (900px wide) ready to share
 * via WhatsApp or save to Downloads without pixelation.
 */
export function generateOrderInvoicePngDataUrl(
  order: DeliveryOrder,
  products: Product[],
  customerPhone?: string,
): string {
  const W = 900;
  const PAD = 48;
  const INNER_W = W - PAD * 2;
  const lines = resolveOrderInvoiceLines(order, products);
  const shortId = order.id.slice(0, 8).toUpperCase();
  const dateLabel = formatInvoiceDateTime(order.createdAtMs);
  const statusLabel = getStatusLabel(order.status);

  // Measure text first on a scratch canvas so the height fits every item cleanly
  const probe = document.createElement('canvas');
  const pCtx = probe.getContext('2d');
  if (!pCtx) {
    throw new Error('No se pudo generar la imagen de la factura.');
  }

  pCtx.font = '600 24px "DM Sans", system-ui, sans-serif';
  const addressLines = wrapTextLines(pCtx, order.address || 'Barrio Naco, Cortés', INNER_W - 180, 3);

  pCtx.font = '600 25px "DM Sans", system-ui, sans-serif';
  const preparedRows = lines.map((line) => ({
    ...line,
    wrappedName: wrapTextLines(pCtx, line.name, 410, 2),
  }));

  const headerH = 220;
  const clientCardH = 152 + Math.max(0, addressLines.length - 1) * 32 + (customerPhone ? 36 : 0);
  const tableHeaderH = 54;
  const rowsHeight = preparedRows.reduce(
    (sum, r) => sum + 36 + r.wrappedName.length * 32,
    0,
  );
  const promoRowH = order.includesFreePanTostado ? 66 : 0;
  const totalsBlockH = 232;
  const footerH = 108;

  const totalH =
    headerH +
    32 +
    clientCardH +
    28 +
    tableHeaderH +
    Math.max(76, rowsHeight) +
    promoRowH +
    28 +
    totalsBlockH +
    footerH;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo renderizar la imagen de factura.');
  }

  // Warm paper background
  ctx.fillStyle = '#FAF7F0';
  ctx.fillRect(0, 0, W, totalH);

  // Outer card frame
  drawRoundedRect(ctx, 18, 18, W - 36, totalH - 36, 28);
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#DFD7BF';
  ctx.stroke();

  // Clip inside inner frame for crisp top emerald header
  ctx.save();
  drawRoundedRect(ctx, 18, 18, W - 36, headerH, 28);
  ctx.clip();

  const headerGrad = ctx.createLinearGradient(18, 18, W - 18, headerH + 18);
  headerGrad.addColorStop(0, '#072613');
  headerGrad.addColorStop(0.55, '#0D6B33');
  headerGrad.addColorStop(1, '#0E9F4A');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(18, 18, W - 36, headerH);

  // Gold accent bar at bottom of header
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(18, 18 + headerH - 7, W - 36, 7);
  ctx.restore();

  // Header Typography
  ctx.fillStyle = '#FDE047';
  ctx.font = '800 34px "Bricolage Grotesque", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PULPERÍA LA ESTACIÓN 67', PAD, 84);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 22px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Barrio Naco, Cortés · Pedidos a Domicilio', PAD, 118);

  // Invoice Title & Order ID pill on bottom row of header
  ctx.fillStyle = '#FEF08A';
  ctx.font = '700 20px "IBM Plex Mono", monospace';
  ctx.fillText(`FACTURA DE PEDIDO  #${shortId}`, PAD, 168);

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText(dateLabel, PAD, 200);

  // Status badge on right side of header
  ctx.font = '800 18px "DM Sans", system-ui, sans-serif';
  const badgeW = Math.max(190, ctx.measureText(statusLabel).width + 36);
  const badgeX = W - PAD - badgeW;
  const badgeY = 152;
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, 42, 12);
  ctx.fillStyle =
    order.status === 'entregado'
      ? '#DCFCE7'
      : order.status === 'cancelado'
        ? '#FEE2E2'
        : '#FDE047';
  ctx.fill();
  ctx.fillStyle = order.status === 'cancelado' ? '#991B1B' : '#0A2E17';
  ctx.textAlign = 'center';
  ctx.fillText(statusLabel, badgeX + badgeW / 2, badgeY + 27);
  ctx.textAlign = 'left';

  // Client & Delivery Information Box
  let y = 18 + headerH + 26;
  drawRoundedRect(ctx, PAD, y, INNER_W, clientCardH, 20);
  ctx.fillStyle = '#FAF7F0';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E5DEC9';
  ctx.stroke();

  let infoY = y + 38;
  ctx.fillStyle = '#0D7A3A';
  ctx.font = '800 18px "DM Sans", system-ui, sans-serif';
  ctx.fillText('DATOS DE ENTREGA', PAD + 24, infoY);
  infoY += 36;

  ctx.fillStyle = '#4C6453';
  ctx.font = '700 22px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Cliente:', PAD + 24, infoY);
  ctx.fillStyle = '#0A2E17';
  ctx.font = '700 24px "DM Sans", system-ui, sans-serif';
  ctx.fillText(order.customerName, PAD + 148, infoY);
  infoY += 36;

  if (customerPhone) {
    ctx.fillStyle = '#4C6453';
    ctx.font = '700 22px "DM Sans", system-ui, sans-serif';
    ctx.fillText('WhatsApp:', PAD + 24, infoY);
    ctx.fillStyle = '#0D7A3A';
    ctx.font = '700 23px "IBM Plex Mono", monospace';
    ctx.fillText(customerPhone, PAD + 148, infoY);
    infoY += 36;
  }

  ctx.fillStyle = '#4C6453';
  ctx.font = '700 22px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Entrega:', PAD + 24, infoY);
  ctx.fillStyle = '#0A2E17';
  ctx.font = '600 23px "DM Sans", system-ui, sans-serif';
  addressLines.forEach((line, idx) => {
    ctx.fillText(line, PAD + 148, infoY + idx * 32);
  });

  // Product Table Header
  y += clientCardH + 24;
  drawRoundedRect(ctx, PAD, y, INNER_W, tableHeaderH, 14);
  ctx.fillStyle = '#ECFDF5';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#BBF7D0';
  ctx.stroke();

  ctx.fillStyle = '#0A2E17';
  ctx.font = '800 19px "DM Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CANT.', PAD + 48, y + 34);
  ctx.textAlign = 'left';
  ctx.fillText('PRODUCTO', PAD + 106, y + 34);
  ctx.textAlign = 'right';
  ctx.fillText('P. UNIT.', W - PAD - 170, y + 34);
  ctx.fillText('IMPORTE', W - PAD - 20, y + 34);

  // Product Table Rows
  y += tableHeaderH + 10;
  preparedRows.forEach((row, idx) => {
    const rowH = 36 + row.wrappedName.length * 32;
    if (idx % 2 === 1) {
      ctx.fillStyle = '#FAF7F0';
      ctx.fillRect(PAD, y, INNER_W, rowH);
    }

    const baseLineY = y + 36;

    // Qty badge
    ctx.fillStyle = '#0D7A3A';
    ctx.font = '700 24px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${row.quantity}x`, PAD + 48, baseLineY);

    // Product name
    ctx.fillStyle = '#0A2E17';
    ctx.font = '600 24px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    row.wrappedName.forEach((nameLine, lineIdx) => {
      ctx.fillText(nameLine, PAD + 106, baseLineY + lineIdx * 32);
    });

    // Unit price
    ctx.fillStyle = '#4C6453';
    ctx.font = '500 22px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      row.unitPrice !== null ? formatLps(row.unitPrice) : '—',
      W - PAD - 170,
      baseLineY,
    );

    // Line subtotal
    ctx.fillStyle = '#0A2E17';
    ctx.font = '700 23px "IBM Plex Mono", monospace';
    ctx.fillText(
      row.lineTotal !== null ? formatLps(row.lineTotal) : '—',
      W - PAD - 20,
      baseLineY,
    );

    // Subtle divider
    y += rowH;
    ctx.strokeStyle = '#ECE6D4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD, y);
    ctx.lineTo(W - PAD, y);
    ctx.stroke();
  });

  if (order.includesFreePanTostado) {
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(PAD, y, INNER_W, 56);
    ctx.fillStyle = '#92400E';
    ctx.font = '700 22px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('1x', PAD + 48, y + 36);
    ctx.textAlign = 'left';
    ctx.font = '700 22px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Pan Tostado (Regalo promocional)', PAD + 106, y + 36);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0D7A3A';
    ctx.font = '800 22px "IBM Plex Mono", monospace';
    ctx.fillText('GRATIS', W - PAD - 20, y + 36);
    y += 56;
  }

  // Totals Card
  y += 22;
  const totalUnits = lines.reduce((sum, item) => sum + item.quantity, 0) || order.itemCount;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3A5643';
  ctx.font = '600 24px "DM Sans", system-ui, sans-serif';
  ctx.fillText(
    `Subtotal (${totalUnits} ${totalUnits === 1 ? 'producto' : 'productos'})`,
    PAD + 16,
    y + 32,
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0A2E17';
  ctx.font = '700 25px "IBM Plex Mono", monospace';
  ctx.fillText(formatLps(order.subtotal), W - PAD - 16, y + 32);

  y += 46;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#3A5643';
  ctx.font = '600 24px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Envío en moto', PAD + 16, y + 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = order.deliveryFee <= 0 ? '#0D7A3A' : '#0A2E17';
  ctx.font = '700 25px "IBM Plex Mono", monospace';
  ctx.fillText(formatDeliveryFee(order.deliveryFee), W - PAD - 16, y + 32);

  // Grand Total Highlight Banner
  y += 54;
  drawRoundedRect(ctx, PAD, y, INNER_W, 86, 20);
  const totalGrad = ctx.createLinearGradient(PAD, y, W - PAD, y);
  totalGrad.addColorStop(0, '#08351A');
  totalGrad.addColorStop(1, '#0D7A3A');
  ctx.fillStyle = totalGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FDE047';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px "Bricolage Grotesque", system-ui, sans-serif';
  ctx.fillText('TOTAL A PAGAR', PAD + 28, y + 53);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FDE047';
  ctx.font = '800 36px "IBM Plex Mono", monospace';
  ctx.fillText(formatLps(order.total), W - PAD - 28, y + 56);

  // Clean Footer with Delivery Coordination Prompt
  y += 124;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0D7A3A';
  ctx.font = '700 21px "DM Sans", system-ui, sans-serif';
  ctx.fillText('¿Confirmamos la entrega de tu pedido? ¡Gracias por tu compra!', W / 2, y);

  ctx.fillStyle = '#5B6B60';
  ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Pago al recibir en tu puerta · Pulpería La Estación 67 · Barrio Naco, Cortés', W / 2, y + 30);

  return canvas.toDataURL('image/png');
}
