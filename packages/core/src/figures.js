// Figuras (durações) de um compasso: o número é o denominador da figura —
// 1 = semibreve, 2 = mínima, 4 = semínima, 8 = colcheia, 16 = semicolcheia, 32 = fusa.
// No texto da cifra a figura vai depois de dois-pontos: "C:8" (acorde em colcheia),
// "-:4" (pausa de semínima), "pausa:2" (pausa de mínima). Sem sufixo, vale o tempo da fórmula.
export const FIGURE_NAMES = { 1: 'semibreve', 2: 'mínima', 4: 'semínima', 8: 'colcheia', 16: 'semicolcheia', 32: 'fusa' };
export const FIGURES = [1, 2, 4, 8, 16, 32];
export const FIGURE_REST_GLYPHS = { 1: '𝄻', 2: '𝄼', 4: '𝄽', 8: '𝄾', 16: '𝄿', 32: '𝅀' };
export const TICKS_PER_WHOLE = 32; // 1/32 de semibreve = uma fusa

const FIGURE_RE = /^(.*):(\d{1,2})$/;

/** "C:8" → { tok: 'C', figure: 8 }; "C" → { tok: 'C', figure: null }; "C:maj7" fica inteiro. */
export function splitFigure(tok) {
  const s = String(tok);
  const m = s.match(FIGURE_RE);
  if (!m || !m[1]) return { tok: s, figure: null };
  return { tok: m[1], figure: +m[2] };
}
/** O nome do acorde/pausa sem o sufixo de figura. */
export function tokenName(tok) { return splitFigure(tok).tok; }
/** A figura válida de um token ("C:8" → 8), ou null. */
export function tokenFigure(tok) {
  const f = splitFigure(tok).figure;
  return f != null && FIGURE_NAMES[f] ? f : null;
}
/** Quantos TICKS_PER_WHOLE uma figura ocupa (semibreve 32, mínima 16, …); null se não existir. */
export function figureTicks(fig) {
  if (!FIGURE_NAMES[fig]) return null;
  return TICKS_PER_WHOLE / fig;
}
export function figureName(fig) { return FIGURE_NAMES[fig] || ''; }
/** "8" virado figura: 8 → colcheia. */
export function figureOfTicks(ticks) {
  const fig = TICKS_PER_WHOLE / ticks;
  return Number.isInteger(fig) && FIGURE_NAMES[fig] ? fig : null;
}
