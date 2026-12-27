import { estimate } from "./profit.ts";

export const forecastKeys = ["mode", "price", "cost", "rate", "variable", "quantity", "opening", "payDay", "receiveDay"];
const amount = (value: string) => /^\d{1,12}$/.test(value);
type Sheet = Record<string, string>;

export function fixedBudget(sheet: Sheet) {
  return BigInt(sheet.ads) + BigInt(sheet.production) + BigInt(sheet.other);
}

export function forecast(sheet: Sheet) {
  const { mode, price, cost, rate, variable, quantity, opening, payDay, receiveDay } = sheet;
  const affiliate = mode === "Tiếp thị liên kết";
  if ((!affiliate && mode !== "Bán trực tiếp") ||
      ![sheet.ads, sheet.production, sheet.other, opening].every(amount) ||
      !/^\d{1,6}$/.test(quantity) || !payDay || !receiveDay) return null;
  const result = estimate({ affiliate, price, cost, rate, other: variable, ads: "0", orders: "1" });
  if (!result) return null;
  const fixed = fixedBudget(sheet);
  const income = affiliate ? result.amount : BigInt(price);
  const units = BigInt(quantity);
  const revenue = income * units;
  const costs = fixed + (income - result.unit) * units;
  const profit = revenue - costs;
  const breakEven = result.unit > 0n ? (fixed + result.unit - 1n) / result.unit :
    fixed === 0n && result.unit === 0n ? 0n : null;
  const cash = [
    { date: payDay, label: "Chi", amount: -costs },
    { date: receiveDay, label: "Thu", amount: revenue },
  ].sort((a, b) => a.date.localeCompare(b.date));
  let balance = BigInt(opening);
  let shortfall = 0n;
  const flow = cash.map(row => {
    balance += row.amount;
    if (balance < -shortfall) shortfall = -balance;
    return { ...row, balance };
  });
  return { fixed, revenue, costs, profit, unit: result.unit, units, breakEven, balance, flow, shortfall };
}
