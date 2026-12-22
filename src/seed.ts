import { roles, stages, type Data } from "./model";
export const sampleNames =
  "Tai nghe Bluetooth|Loa mini|Bàn phím cơ|Chuột không dây|Pin dự phòng|Nồi chiên không dầu|Máy xay sinh tố|Máy hút bụi|Quạt để bàn|Ấm siêu tốc|Bình giữ nhiệt|Thảm yoga|Đèn đọc sách|Ghế gấp|Gối cổ|Balo laptop|Túi đeo chéo|Ví da|Mũ lưỡi trai|Kính râm".split(
    "|",
  );
const groups = ["Công nghệ", "Gia dụng", "Đời sống", "Phụ kiện"];
export function seed(): Data {
  return {
    version: 1,
    brand: null,
    drafts: [],
    posts: [],
    scheduleChecks: [],
    scheduleFailures: [],
    commands: [],
    teams: [],
    customers: [],
    orders: [],
    expenses: [],
    adProfiles: [],
    campaignPlans: [],
    dark: false,
    connections: ["", "", ""],
    agents: roles.map((_, i) => ({
      name: ["Minh", "Linh", "Huy", "An", "Vy", "Nam", "Hà"][i],
      permission: [
        "Điều phối nhiệm vụ",
        "Đọc danh mục",
        "Rà soát kho",
        "Soạn bản nháp",
        "Lập kế hoạch",
        "Đề xuất sản phẩm",
        "Tổng hợp số liệu",
      ][i],
      active: true,
      history: [],
    })),
    products: sampleNames.map((name, i) => ({
      origin: "Mẫu",
      code: "SP" + String(i + 1).padStart(3, "0"),
      name,
      category: groups[Math.floor(i / 5)],
      price:
        [
          450, 320, 680, 220, 390, 1450, 750, 980, 260, 340, 190, 240, 180, 280,
          120, 490, 270, 350, 150, 290,
        ][i] * 1000,
      url: "",
    })),
    tasks: [
      "Nghiên cứu xu hướng đồ gia dụng",
      "Viết bài giới thiệu tai nghe Bluetooth",
      "Rà soát liên kết mua hàng",
      "Lập kế hoạch marketing tuần tới",
    ].map((title, i) => ({
      title,
      id: String(i),
      time: new Date().toLocaleString("vi"),
      agent: [1, 3, 2, 4][i],
      stage: stages[i < 2 ? 1 : 0],
      result: "",
    })),
  };
}
