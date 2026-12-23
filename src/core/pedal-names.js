// Names as the pedals keep them: plain letters, digits and signs, 10 characters
// on the GP-50 and 15 on the GP-200 (both read from our pedals, 2026-12-23).

export const NAME_MAX = Object.freeze({ "GP-50": 10, "GP-200": 15 });

/** A name the pedal can hold, made from any text; "" if nothing is left. */
export function toPedalName(pedal, text) {
  const plain = String(text ?? "").normalize("NFD").replace(/[^\x20-\x7e]|\$/g, "");
  return plain.replace(/ +/g, " ").trim().slice(0, NAME_MAX[pedal]).trim();
}

export const nameFromFile = (pedal, fileName) => toPedalName(pedal, fileName.replace(/\.[^.]*$/, ""));

export const nameProblem = (pedal, name) =>
  !name ? "Give it a name." : toPedalName(pedal, name) !== name ? `Use up to ${NAME_MAX[pedal]} plain letters, digits and signs.` : null;
