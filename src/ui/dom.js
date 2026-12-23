export const $ = (sel) => document.querySelector(sel);

/** el("p", { className: "x" }, "text", child, null) */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.includes("-")) node.setAttribute(k, v);
    else if (v !== undefined) node[k] = v;
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

export const button = (text, onclick, props = {}) => el("button", { type: "button", textContent: text, onclick, ...props });
export const when = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
