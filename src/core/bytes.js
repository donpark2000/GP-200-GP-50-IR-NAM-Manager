// Small byte helpers shared by both pedals' messages.

export const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(" ");

export const sameBytes = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export const toNibbles = (bytes) => Array.from(bytes).flatMap((b) => [b >> 4, b & 0x0f]);

/** Undoes toNibbles; throws on anything that can't have come from it. */
export function fromNibbles(nibbles) {
  if (nibbles.length % 2) throw new Error(`${nibbles.length} nibbles, expected an even number`);
  if (nibbles.some((n) => n > 0x0f)) throw new Error("not split into nibbles");
  return Array.from({ length: nibbles.length / 2 }, (_, i) => (nibbles[2 * i] << 4) | nibbles[2 * i + 1]);
}

export const u16 = (b, i) => b[i] | (b[i + 1] << 8);
export const u32 = (b, i) => (u16(b, i) | (u16(b, i + 2) << 16)) >>> 0;

export const NAME_LEN = 16;

/** The text up to the first zero byte. */
export function readName(bytes, at) {
  const field = bytes.slice(at, at + NAME_LEN);
  const end = field.indexOf(0);
  return String.fromCharCode(...(end < 0 ? field : field.slice(0, end)));
}
