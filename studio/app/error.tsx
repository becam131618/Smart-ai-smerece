"use client";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <div className="center">
      <h2>Không thể tải dữ liệu</h2>
      <p>Kiểm tra kết nối và cấu hình PostgreSQL của Studio.</p>
      <button className="primary" onClick={reset}>
        Thử lại
      </button>
    </div>
  );
}
