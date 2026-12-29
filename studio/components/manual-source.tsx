"use client";
import { startTransition, useActionState } from "react";
import { importSource } from "@/lib/hunt";

export function ManualSource({scope}:{scope:string}) {
  const [error, submit, pending] = useActionState(importSource, "");
  return (
    <details>
      <summary className="cursor-pointer font-semibold">
        Nhập thủ công từ Shopee hoặc Lazada
      </summary>
      <form className="stack mt-4" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        if (!pending) startTransition(() => submit(data));
      }}>
        <input type="hidden" name="scope" value={scope}/>
        <p>Dán liên kết đầy đủ từ trang sản phẩm. Studio lấy mã từ liên kết,
          bỏ tham số theo dõi và tạo nhiệm vụ mới. Bạn tự kiểm tra giá, ảnh và tồn kho.</p>
        <label>Liên kết sản phẩm
          <input name="link" type="url" required maxLength={2000} placeholder="https://shopee.vn/product/123/456" />
        </label>
        <label>Tên sản phẩm<input name="name" required maxLength={160} /></label>
        <label>Nhà bán<input name="supplier" required maxLength={160} /></label>
        <label>Giá bán (đồng)
          <input name="price" required inputMode="numeric" pattern="[1-9][0-9]{0,11}" />
        </label>
        <label>Liên kết ảnh HTTPS từ cùng sàn
          <input name="image" type="url" required maxLength={2000} />
        </label>
        <small>Trình duyệt tải ảnh trực tiếp từ nguồn sau khi lưu.</small>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={pending}>
          {pending ? "Đang tạo…" : "Tạo nhiệm vụ nháp"}
        </button>
      </form>
    </details>
  );
}
