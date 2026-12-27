export const objections = {
  price: ["Giá vượt ngân sách của mình.", "Bạn muốn giữ tổng chi phí trong khoảng nào? Mình sẽ đối chiếu đúng phân loại và phí giao hàng trước khi gợi ý."],
  fit: ["Mình chưa chắc sản phẩm phù hợp.", "Bạn cần tính năng nào nhất? Mình sẽ kiểm tra thông số của đúng phiên bản với nhà bán trước khi xác nhận."],
  returns: ["Nếu không phù hợp thì có được đổi trả không?", "Mình sẽ kiểm tra thời hạn, chi phí và điều kiện đổi trả trên trang của nhà bán trước khi trả lời."],
  time: ["Mình muốn suy nghĩ thêm.", "Bạn cứ cân nhắc nhé. Mình chỉ liên hệ lại nếu bạn đồng ý và chọn thời gian phù hợp."],
};

export function consultation(source: Record<string, string>, need: string, topic: keyof typeof objections) {
  const [objection, reply] = objections[topic];
  const price = Number(source.price).toLocaleString("vi-VN");
  return {
    question: need ? "Mình đang tìm sản phẩm cho nhu cầu sau. " + need.slice(0, 1800) : "Bạn có thể tư vấn cho mình một sản phẩm không?",
    answer: "Bạn tham khảo " + source.name + " của " + source.supplier + " nhé. Giá ghi nhận là " +
      price + " đ, có thể thay đổi. Bạn ưu tiên tiêu chí nào để mình kiểm tra trước?",
    objection, reply,
  };
}

export function followUp(customer: Record<string, string> | undefined, today: string) {
  if (customer?.status === "Ngừng liên hệ") return "Ngừng liên hệ";
  if (!customer?.next) return "Chưa hẹn";
  return (customer.next < today ? "Quá hẹn" : customer.next === today ? "Hẹn hôm nay" : "Hẹn lại") + " · " + customer.next;
}
