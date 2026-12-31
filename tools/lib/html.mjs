// html`...` escapes every value unless it was itself made with html`...` or raw().
export class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(String(s));
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const put = (v) => v === null || v === undefined || v === false || v === true ? "" : Array.isArray(v) ? v.map(put).join("") : v instanceof Raw ? v.s : esc(v);
export const html = (s, ...v) => raw(s.reduce((a, x, i) => a + x + (i < v.length ? put(v[i]) : ""), ""));
