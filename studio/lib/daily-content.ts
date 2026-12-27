const prompts = [
  ["Bạn sẽ dùng sản phẩm ở đâu?", "Hãy hình dung một ngày thường và chọn lúc bạn cần sản phẩm nhất.", "Đặt sản phẩm vào bối cảnh sử dụng thực tế."],
  ["Điều gì khiến bạn mất thời gian?", "Ghi lại một bất tiện bạn gặp thường xuyên rồi thử lại đúng tình huống đó.", "Quay tình huống gây bất tiện và kết quả thử thực tế."],
  ["Tiêu chí nào quan trọng nhất?", "Chọn hai tiêu chí bắt buộc và đối chiếu từng tiêu chí với thông số của phiên bản bạn định mua.", "Quay cận cảnh thông số và đánh dấu tiêu chí đã kiểm tra."],
  ["Lần đầu sử dụng cần làm gì?", "Đọc hướng dẫn đi kèm, kiểm tra điều kiện sử dụng rồi thử từng bước.", "Quay chậm từng thao tác theo hướng dẫn của nhà sản xuất."],
  ["Bạn còn băn khoăn điều gì?", "Nếu mô tả chưa rõ, hãy hỏi người bán về đúng phiên bản và lưu lại câu trả lời trước khi quyết định.", "Đặt câu hỏi trên màn hình và minh họa bằng tài liệu đã kiểm chứng."],
  ["Đã tính đủ chi phí chưa?", "Kiểm tra tổng tiền sau phí giao hàng, thời hạn đổi trả và điều kiện áp dụng trước khi đặt.", "Minh họa cách kiểm tra phí và đổi trả, che thông tin cá nhân."],
  ["Bạn đã có đủ thông tin để chọn chưa?", "Thử trả lời ba câu hỏi. Bạn cần gì? Phiên bản nào phù hợp? Nếu cần đổi trả thì làm thế nào?", "Hiện lần lượt ba câu hỏi và dừng để người xem tự trả lời."],
];

const calls = new Map([
  ["Facebook", "Bình luận tiêu chí bạn muốn xem thử."],
  ["TikTok", "Lưu video để đối chiếu khi chọn mua."],
  ["YouTube", "Để lại câu hỏi cho video hướng dẫn tiếp theo."],
  ["Zalo", "Trả lời tin này nếu bạn muốn được tư vấn thêm."],
  ["Website", "Xem thông tin chi tiết của sản phẩm trước khi chọn."],
]);

export function dailyContent(product: string, channel: string, theme: string, weekday: number) {
  const [question, advice, scene] = prompts[weekday];
  const cta = calls.get(channel) ?? "Xem thêm thông tin sản phẩm.";
  return {
    headline: product + " · " + question,
    body: "Khi cân nhắc " + product + ", hãy bắt đầu từ chủ đề “" + theme.toLowerCase() +
      "”. " + advice,
    script: [
      "Mở đầu — Đưa " + product + " vào khung hình. “" + question + "”",
      "Minh họa — " + scene,
      "Lời dẫn — “" + advice + "”",
      "Kết — Hiện lời kêu gọi hành động trên màn hình.",
    ].join("\n"),
    cta,
  };
}

export type ContentVersion = {
  metrics?: import("./performance").Metrics;
  publication?: { day: string; time: string; status: "scheduled" | "done" | "cancelled" };
  campaign: Record<string, string>;
  date: string;
  number: number;
  status: "pending" | "approved" | "revise";
  draft: ReturnType<typeof dailyContent>;
  at: string;
};

export function latestContent(library: ContentVersion[], campaign: Record<string, string>, date: string) {
  return library.findLast(item => item.date === date &&
    Object.keys(campaign).length === Object.keys(item.campaign).length &&
    Object.entries(campaign).every(([key, value]) => item.campaign[key] === value));
}

export function publicationList(library: ContentVersion[]) {
  return library.map((item, index) => ({ item, index }))
    .filter(({ item }) => item.status === "approved" && item.publication)
    .sort((a, b) => {
      const left = a.item.publication!;
      const right = b.item.publication!;
      return (left.day + left.time).localeCompare(right.day + right.time);
    });
}
