import type { Data } from "./model";
export type BrandChoice = NonNullable<Data["brand"]>;
export function launch(b: BrandChoice, day: string) {
  const titles = [
    "Viết một câu mô tả người cần sản phẩm " +
      b.category.toLowerCase() +
      " và vấn đề họ gặp.",
    "Ghi ba từ khóa người mua thường dùng và kiểm tra gợi ý tìm kiếm.",
    "Chọn ba sản phẩm cùng nhóm, lưu nguồn và ngày khảo sát.",
    "So sánh giá của ba sản phẩm theo cùng quy cách.",
    "Đọc đánh giá công khai và ghi ba phàn nàn thường gặp.",
    "Kiểm tra nhà cung cấp, chính sách đổi trả và điều kiện hoa hồng.",
    "Chấm điểm trong Săn hàng. Ghi rõ dữ liệu nào còn thiếu.",
    "Kiểm tra tên " + b.name + " trên mạng xã hội và cơ sở dữ liệu nhãn hiệu.",
    "Viết mô tả kênh trong hai câu, nêu lợi ích cụ thể cho người xem.",
    "Phác thảo ảnh đại diện dễ nhận ra trên màn hình nhỏ.",
    "Chọn một kênh thử nghiệm và kiểm tra điều kiện tham gia Affiliate.",
    "Viết năm câu hỏi người mua có thể đặt trước khi mua.",
    "Chọn một câu hỏi và viết kịch bản video 30 giây.",
    "Chuẩn bị tư liệu tự quay hoặc có quyền sử dụng.",
    "Quay thử đoạn mở đầu nêu vấn đề trong ba giây.",
    "Dựng bản nháp có phụ đề và xem lại khi tắt tiếng.",
    "Đối chiếu thông số với nguồn, bỏ nhận xét trải nghiệm chưa có thật.",
    "Viết bài so sánh hai lựa chọn cùng tầm giá.",
    "Chuẩn bị nội dung công khai quan hệ tiếp thị nếu có hoa hồng.",
    "Kiểm tra liên kết chính thức nếu đã có quyền. Nếu chưa, giữ bản nháp không gắn link.",
    "Lập lịch mô phỏng cho ba nội dung đầu tiên.",
    "Xem lại video trên điện thoại và ghi điểm khó hiểu.",
    "Thử hai tiêu đề cho cùng một video.",
    "Viết câu trả lời khi khách cho rằng giá quá cao.",
    "Chuẩn bị một lựa chọn thay thế rẻ hơn và nêu hạn chế.",
    "Kiểm tra lại giá và điều kiện ưu đãi tại nguồn.",
    "Nếu đã có bài thật, ghi lượt xem và phản hồi. Nếu chưa, rà soát bản nháp.",
    "Chọn một chủ đề cần thử tiếp và ghi lý do.",
    "Tổng hợp chi phí thực, ghi riêng dữ liệu chưa có.",
    "Quyết định giữ hay đổi hướng cho " +
      b.name +
      " và đặt mục tiêu tháng sau.",
  ];
  const plan = b.plan;
  if (!plan) return [];
  return titles.map((title, i) => {
    const date = new Date(Date.parse(plan.start) + 86400000 * i)
      .toISOString()
      .slice(0, 10);
    return {
      n: i + 1,
      title,
      date,
      done: plan.done.includes(i + 1),
      due: date <= day,
    };
  });
}
