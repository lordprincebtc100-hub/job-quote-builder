export const settings = [["Target margin (%)", "2", 0.0, 99.99]];
export const columns = [
  ["Quantity or hours", "2", 0.01, 100000.0],
  ["Cost per unit", "2", 0.0, 100000.0],
];
export const example = [
  [25],
  [
    [8, 40],
    [2, 65],
    [1, 30],
  ],
  ["Labour", "Materials", "Travel"],
];
const decimal = (n) =>
  (n / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const money = decimal;

// Parse fixed precision fields from text to avoid floating point input rounding.
function parse(value, [label, precision, min, max]) {
  if (typeof value !== "string" && typeof value !== "number")
    throw Error(label + " is required.");
  const text = String(value).trim();
  if (precision === "time") {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(text))
      throw Error("Enter an appointment time.");
    return Number(text.slice(0, 2)) * 60 + Number(text.slice(3));
  }
  const [whole, fraction = ""] = text.split(".");
  if (
    text.length > 30 ||
    !/^\d+(?:\.\d+)?$/.test(text) ||
    fraction.length > Number(precision) ||
    Number(text) < min ||
    Number(text) > max
  )
    throw Error(
      label +
        " must be " +
        min +
        " to " +
        max +
        " with up to " +
        precision +
        " decimal places.",
    );
  return Number(whole + fraction.padEnd(Number(precision), "0"));
}
export function quoteMetrics(inputs, entries) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 50)
    throw Error("Include 1 to 50 rows.");
  if (!Array.isArray(inputs) || inputs.length !== settings.length)
    throw Error("Check the plan settings.");
  const [goal, second] = settings.map((field, i) => parse(inputs[i], field));
  const rows = Array.from(entries, (row, i) => {
    if (!Array.isArray(row) || row.length !== columns.length)
      throw Error("Check fields in row " + (i + 1));
    try {
      return columns.map((field, j) => parse(row[j], field));
    } catch (e) {
      throw Error("Row " + (i + 1) + ": " + e.message);
    }
  });
  let total = 0;
  const lines = rows.map(([qty, rate]) => {
    const cost = Math.round((qty * rate) / 100);
    total += cost;
    return ["Cost", decimal(qty) + " × " + money(rate), money(cost)];
  });
  const denominator = BigInt(10000 - goal);
  const quote = (BigInt(total) * 10000n + denominator - 1n) / denominator;
  if (quote > 1000000000000000n)
    throw Error("Quote exceeds supported range. Reduce the margin or cost.");
  return {
    costCents: total,
    quoteCents: Number(quote),
    targetMarginBps: goal,
    report: [
      money(Number(quote)),
      "Minimum pre-tax quote",
      lines,
      "Costs " + money(total) + " · Gross profit " + money(Number(quote) - total),
    ],
  };
}

export function calculate(inputs, entries) {
  return quoteMetrics(inputs, entries).report;
}

// Gross margin at a locked, pre-tax quote price after estimated cost changes.
// Compare exact integers, before rounding the display to two decimal places.
export function heldQuoteRisk(base, changed) {
  const price = BigInt(base.quoteCents);
  const cost = BigInt(changed.costCents);
  const profit = price - cost;
  const increase = Math.max(0, changed.quoteCents - base.quoteCents);
  const summary = "At original quote " + money(base.quoteCents) +
    " · Modeled gross profit " + money(Number(profit)) +
    " · Increase needed for target " + money(increase);
  if (price === 0n) return summary + " · Margin undefined at zero quote";
  const scaled = profit * 10000n;
  const magnitude = scaled < 0n ? -scaled : scaled;
  const rounded = (magnitude * 2n + price) / (price * 2n);
  const bps = scaled < 0n ? -rounded : rounded;
  const below = scaled < price * BigInt(base.targetMarginBps);
  return summary + " · Modeled margin " + decimal(Number(bps)) + "%" +
    (below ? " (below target " : " (meets target ") +
    decimal(base.targetMarginBps) + "%)";
}
