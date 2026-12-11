// Generador puro de comandos ESC/POS para impresoras térmicas Bluetooth Classic (58mm y 80mm).
// Translitera acentos a ASCII limpio para evitar caracteres corruptos en impresoras económicas.

import { formatLps, type PrintableReceipt } from '../data/catalog';
import type { ThermalPaperWidth } from './nativeBluetoothBridge';

const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

const CMD_INIT = [ESC, 0x40];
const CMD_ALIGN_LEFT = [ESC, 0x61, 0x00];
const CMD_ALIGN_CENTER = [ESC, 0x61, 0x01];
const CMD_BOLD_ON = [ESC, 0x45, 0x01];
const CMD_BOLD_OFF = [ESC, 0x45, 0x00];
const CMD_SIZE_NORMAL = [GS, 0x21, 0x00];
const CMD_SIZE_TALL = [GS, 0x21, 0x01];
const CMD_FEED_4 = [ESC, 0x64, 0x04];
const CMD_PARTIAL_CUT = [GS, 0x56, 0x42, 0x00];

function sanitizeAscii(input: string): string {
  const replaced = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ñ]/g, 'n')
    .replace(/[Ñ]/g, 'N')
    .replace(/[¡]/g, '!')
    .replace(/[¿]/g, '?')
    .replace(/[·•]/g, '-')
    .replace(/[×]/g, 'x')
    .replace(/[—–]/g, '-');

  let out = '';
  for (let i = 0; i < replaced.length; i += 1) {
    const code = replaced.charCodeAt(i);
    if (code >= 0x20 && code <= 0x7e) {
      out += replaced[i];
    } else if (code === 0x0a) {
      out += '\n';
    }
  }
  return out;
}

class EscPosBuilder {
  private readonly chunks: number[] = [];

  raw(bytes: number[]): this {
    for (const b of bytes) {
      this.chunks.push(b & 0xff);
    }
    return this;
  }

  line(text = ''): this {
    const clean = sanitizeAscii(text);
    for (let i = 0; i < clean.length; i += 1) {
      this.chunks.push(clean.charCodeAt(i));
    }
    this.chunks.push(LF);
    return this;
  }

  wrappedLines(text: string, width: number): this {
    const clean = sanitizeAscii(text).trim();
    if (!clean) return this;
    const words = clean.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= width) {
        current += ` ${word}`;
      } else {
        this.line(current);
        current = word;
      }
    }
    if (current) {
      this.line(current);
    }
    return this;
  }

  divider(width: number, char = '-'): this {
    return this.line(char.repeat(width));
  }

  pair(left: string, right: string, width: number): this {
    const cleanLeft = sanitizeAscii(left);
    const cleanRight = sanitizeAscii(right);
    const maxLeft = Math.max(4, width - cleanRight.length - 1);
    const trimmedLeft =
      cleanLeft.length > maxLeft ? `${cleanLeft.slice(0, maxLeft - 1)}.` : cleanLeft;
    const spaces = Math.max(1, width - trimmedLeft.length - cleanRight.length);
    return this.line(`${trimmedLeft}${' '.repeat(spaces)}${cleanRight}`);
  }

  build(): Uint8Array {
    return new Uint8Array(this.chunks);
  }
}

export function buildEscPosReceipt(
  receipt: PrintableReceipt,
  paperWidth: ThermalPaperWidth = '80mm',
): Uint8Array {
  const cols = paperWidth === '58mm' ? 32 : 42;
  const builder = new EscPosBuilder();

  builder
    .raw(CMD_INIT)
    .raw(CMD_ALIGN_CENTER)
    .raw(CMD_BOLD_ON)
    .raw(CMD_SIZE_TALL)
    .line('PULPERIA LA ESTACION 67')
    .raw(CMD_SIZE_NORMAL)
    .raw(CMD_BOLD_OFF)
    .line('Barrio Naco, Cortes, Honduras')
    .line('Horario: 6:00 AM a 12:00 PM')
    .divider(cols)
    .raw(CMD_ALIGN_LEFT)
    .pair('Ticket:', receipt.ticketId, cols)
    .pair('Fecha:', receipt.dateLabel, cols)
    .pair('Tipo:', receipt.channelLabel, cols)
    .pair('Atendio:', receipt.cashierName, cols);

  if (receipt.customerName) {
    builder.pair('Cliente:', receipt.customerName, cols);
  }
  if (receipt.address) {
    builder.wrappedLines(`Dir: ${receipt.address}`, cols);
  }

  builder
    .divider(cols)
    .raw(CMD_BOLD_ON)
    .pair('CANT - PRODUCTO', 'IMPORTE', cols)
    .raw(CMD_BOLD_OFF);

  for (const item of receipt.items) {
    const label = `${item.quantity}x ${item.name}`;
    const amount = formatLps(item.lineTotal);
    const cleanLabel = sanitizeAscii(label);
    const cleanAmount = sanitizeAscii(amount);

    if (cleanLabel.length + cleanAmount.length + 1 <= cols) {
      builder.pair(cleanLabel, cleanAmount, cols);
    } else {
      builder.wrappedLines(cleanLabel, cols);
      builder.pair(`  (${formatLps(item.unitPrice)} c/u)`, cleanAmount, cols);
    }
  }

  builder
    .divider(cols)
    .pair('Subtotal', formatLps(receipt.subtotal), cols);

  if (receipt.deliveryFee > 0) {
    builder.pair('Envio moto', formatLps(receipt.deliveryFee), cols);
  }

  builder
    .divider(cols, '=')
    .raw(CMD_BOLD_ON)
    .raw(CMD_SIZE_TALL)
    .pair('TOTAL', formatLps(receipt.total), cols)
    .raw(CMD_SIZE_NORMAL)
    .raw(CMD_BOLD_OFF);

  if (receipt.cashReceived !== undefined && receipt.cashReceived > 0) {
    builder
      .pair('Efectivo', formatLps(receipt.cashReceived), cols)
      .raw(CMD_BOLD_ON)
      .pair('Cambio', formatLps(receipt.changeGiven ?? 0), cols)
      .raw(CMD_BOLD_OFF);
  }

  builder
    .divider(cols)
    .raw(CMD_ALIGN_CENTER)
    .raw(CMD_BOLD_ON)
    .line('Gracias por su compra!')
    .raw(CMD_BOLD_OFF)
    .line('Pulperia La Estacion 67 - Barrio Naco')
    .raw(CMD_FEED_4)
    .raw(CMD_PARTIAL_CUT);

  return builder.build();
}

export function buildEscPosTestTicket(
  paperWidth: ThermalPaperWidth = '80mm',
  printerName?: string,
): Uint8Array {
  const cols = paperWidth === '58mm' ? 32 : 42;
  const now = new Date().toLocaleString('es-HN', {
    dateStyle: 'short',
    timeStyle: 'short',
  });

  const builder = new EscPosBuilder();
  builder
    .raw(CMD_INIT)
    .raw(CMD_ALIGN_CENTER)
    .raw(CMD_BOLD_ON)
    .raw(CMD_SIZE_TALL)
    .line('PULPERIA LA ESTACION 67')
    .raw(CMD_SIZE_NORMAL)
    .line('PRUEBA DE IMPRESORA TERMICA')
    .raw(CMD_BOLD_OFF)
    .divider(cols)
    .raw(CMD_ALIGN_LEFT)
    .pair('Ancho papel:', paperWidth, cols)
    .pair('Fecha:', now, cols);

  if (printerName) {
    builder.pair('Impresora:', printerName, cols);
  }

  builder
    .divider(cols)
    .raw(CMD_ALIGN_CENTER)
    .raw(CMD_BOLD_ON)
    .line('CONEXION BLUETOOTH OK')
    .raw(CMD_BOLD_OFF)
    .line('Lista para imprimir tickets POS')
    .raw(CMD_FEED_4)
    .raw(CMD_PARTIAL_CUT);

  return builder.build();
}
