const day = 86400000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function midnight(value: string) {
  const ms = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(ms) && iso(ms) === value ? ms : NaN;
}

export function campaignEnd(start: string, days: number) {
  const ms = midnight(start) + (days - 1) * day;
  return [7, 14, 30].includes(days) && Number.isFinite(ms) &&
    ms <= midnight("9999-12-31") ? iso(ms) : null;
}

const formats = new Map([
  ["Facebook", "Soạn bài ảnh và câu hỏi thảo luận"],
  ["TikTok", "Quay video dọc có phụ đề"],
  ["Zalo", "Soạn hỏi đáp cho khách đã đồng ý nhận tin"],
  ["YouTube", "Dựng video hướng dẫn kèm mô tả"],
  ["Website", "Viết mục hướng dẫn trên trang sản phẩm"],
]);

const topics = [
  "tình huống sử dụng", "vấn đề thường gặp", "cách chọn sản phẩm",
  "thao tác mẫu", "giải đáp thắc mắc", "điều kiện mua hàng",
  "tổng hợp câu hỏi trong tuần",
];
const themes = ["Nhu cầu khách hàng", "So sánh lựa chọn", "Gỡ vướng khi sử dụng", "Hỗ trợ quyết định mua", "Chăm sóc sau mua"];

export function schedule(campaign: Record<string, string>, ads?: string, week = 0) {
  const start = midnight(campaign.start);
  const days = (midnight(campaign.end) - start) / day + 1;
  const offset = week * 7;
  if (!Number.isFinite(days) || !Number.isInteger(week) || offset < 0 || offset >= days) return null;
  const total = ads && /^\d{1,12}$/.test(ads) ? Number(ads) : null;
  const format = formats.get(campaign.channel) ?? "Soạn nội dung";
  const rows = Array.from({ length: Math.min(7, days - offset) }, (_, i) => {
    const index = offset + i;
    return {
      date: iso(start + index * day),
      budget: total === null ? null : Math.floor(total / days) + Number(index < total % days),
      action: index === days - 1
        ? "Đối chiếu kết quả với mục tiêu và chọn nội dung cần cải thiện."
        : format + " về " + topics[i] + ".",
    };
  });
  return { days, total, rows, weeks: Math.ceil(days / 7), theme: themes[week % themes.length] };
}
