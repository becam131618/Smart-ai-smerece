export const outcomes = ["Quan tâm", "Đang tư vấn", "Hẹn lại", "Ngừng liên hệ"] as const;
export type Outcome = typeof outcomes[number];
export type Contact = { at: string; outcome: Outcome; detail: string; next: string | null };

export function suggestedDay(today: string, outcome: Outcome) {
  if (outcome === "Ngừng liên hệ") return null;
  const days = { "Quan tâm": 1, "Đang tư vấn": 3, "Hẹn lại": 7 };
  const date = new Date(today + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days[outcome]);
  return date.toISOString().slice(0, 10);
}
