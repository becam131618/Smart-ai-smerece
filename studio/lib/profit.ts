export type Scenario = {
  affiliate: boolean;
  price: string;
  cost: string;
  rate: string;
  other: string;
  ads: string;
  orders: string;
};

export function estimate(input: Scenario) {
  const { affiliate, price, cost, rate, other, ads, orders } = input;
  if (!/^[1-9]\d{0,11}$/.test(price) || !/^[1-9]\d{0,5}$/.test(orders) ||
      ![other, ads, ...(affiliate ? [] : [cost])].every(v => /^\d{1,12}$/.test(v)))
    return null;
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(rate)) return null;
  const points = Math.round(Number(rate.replace(",", ".")) * 100);
  if (points > 10000) return null;

  // Làm tròn phí hoặc hoa hồng đến đồng cho từng đơn.
  const amount = (BigInt(price) * BigInt(points) + BigInt(5000)) / BigInt(10000);
  const unit = (affiliate ? amount : BigInt(price) - BigInt(cost) - amount) - BigInt(other);
  const beforeAds = unit * BigInt(orders);
  const profit = beforeAds - BigInt(ads);
  const zero = BigInt(0);
  const breakEven = unit > zero
    ? (BigInt(ads) + unit - BigInt(1)) / unit
    : null;
  return { amount, unit, profit, breakEven, beforeAds };
}
