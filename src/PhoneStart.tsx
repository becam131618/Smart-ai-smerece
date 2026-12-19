import type { Data } from "./model";
export function PhoneStart({
  data,
  go,
}: {
  data: Data;
  go: (page: number) => void;
}) {
  const count = data.products.filter(
    (p) => p.origin !== "Mẫu" && !p.research?.sample,
  ).length;
  const plan = data.brand?.plan;
  return (
    <section className="mb-3 md:hidden">
      <details>
        <summary>Bắt đầu trên điện thoại</summary>
        <p className="my-2">
          Bạn có thể dùng ngay trên điện thoại. Dữ liệu lưu trong trình duyệt
          này. Hãy sao lưu trước khi đổi trình duyệt hoặc thêm biểu tượng vào
          màn hình chính.
        </p>
        <div className="grid gap-2 text-left">
          <a href="#shopee-affiliate" className="min-h-11 items-center">
            Bắt đầu với Shopee Affiliate →
          </a>
          <button className="primary" onClick={() => go(2)}>
            1. Săn sản phẩm · {count} ngoài mẫu trong kho
          </button>
          <small>
            Chạm Tìm hàng để dò xu hướng. Kiểm tra nguồn, duyệt sản phẩm vào kho
            rồi mở chiến dịch.
          </small>
          <button className="accent" onClick={() => go(5)}>
            2.{" "}
            {plan
              ? "Kế hoạch · " + plan.done.length + "/30"
              : data.brand
                ? "Bắt đầu kế hoạch"
                : "Chọn thử thương hiệu"}
          </button>
          <button className="accent" onClick={() => go(4)}>
            3. Xưởng nội dung · {data.drafts.length} bản nháp
          </button>
          <button className="accent" onClick={() => go(11)}>
            4. Sao lưu trên điện thoại
          </button>
        </div>
      </details>
    </section>
  );
}
