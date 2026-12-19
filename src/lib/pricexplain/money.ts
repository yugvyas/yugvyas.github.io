/**
 * Rupee amounts the Indian way, for PriceXplain's dimension string.
 *
 * One rule everywhere: three significant figures, in lakh (₹1,00,000) below one crore and in
 * crore (₹1,00,00,000) from one crore up, so ₹66,71,536 is "₹66.7 lakh" and ₹1,78,69,680 is
 * "₹1.79 crore". When rounding reaches the next unit it moves up (₹99,96,000 is "₹1.00 crore").
 * Amounts under a lakh are whole rupees with Indian grouping. Ties round half away from zero as
 * the number is written in decimal, like the claims registry.
 */

const LAKH = 1e5;
const CRORE = 1e7;

function roundTo(x: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round(Number((x * f).toPrecision(15))) / f;
}

/** x (> 0) to three significant figures, as text. */
function sig3(x: number): { value: number; text: string } {
  let e = Math.floor(Math.log10(x));
  let decimals = Math.max(0, 2 - e);
  let value = roundTo(x, decimals);
  if (value >= 10 ** (e + 1)) {
    // 9.996 → 10.0: one digit more before the point, one fewer after it.
    e += 1;
    decimals = Math.max(0, 2 - e);
    value = roundTo(x, decimals);
  }
  return { value, text: value.toFixed(decimals) };
}

export function formatInr(rupees: number): string {
  if (!Number.isFinite(rupees) || rupees < 0) throw new Error(`formatInr: not a rupee amount: ${rupees}`);
  const whole = Math.round(rupees);
  if (whole < LAKH) return `₹${whole.toLocaleString('en-IN')}`;
  const lakh = sig3(rupees / LAKH);
  if (lakh.value < 100) return `₹${lakh.text} lakh`;
  return `₹${sig3(rupees / CRORE).text} crore`;
}

const MINUS = '\u2212';

/**
 * A factor's effect in percent, signed, with a true minus sign: "+4.9%", "−12.1%". One decimal,
 * unless that would read as zero; then the file's two ("+0.02%").
 */
export function formatEffect(pct: number): string {
  if (!Number.isFinite(pct)) throw new Error(`formatEffect: not a number: ${pct}`);
  let text = roundTo(Math.abs(pct), 1).toFixed(1);
  if (Number(text) === 0) text = roundTo(Math.abs(pct), 2).toFixed(2);
  if (Number(text) === 0) return '0%';
  return `${pct < 0 ? MINUS : '+'}${text}%`;
}
