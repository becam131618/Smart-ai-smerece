import type { dailyPicks } from "./watch";
import { Photo } from "./Photo";
import { money } from "./services";

export function TrendReport({
  picks,
  file,
  view,
}: {
  picks: ReturnType<typeof dailyPicks>;
  file: boolean;
  view: (url: string) => void;
}) {
  const { weekly, early, ranked, tracked, excluded, fresh, stale } =
    picks.radar;
  if (!picks.rows.length) return null;
  return (
    <div className="my-3 border-y border-current/10 py-3">
      <h3 className="font-bold">Xu hướng hôm nay</h3>
      <p>
        {weekly} tăng theo tuần · {early} tín hiệu sớm
      </p>
      <small>
        {fresh}/{picks.rows.length} sản phẩm có số bán hai tuần còn mới.{" "}
        {stale > 0 && stale + " kỳ cũ hoặc chưa kết thúc."}
      </small>
      {!file && (
        <small>
          {tracked} sản phẩm có bộ đếm lượt bán để theo dõi qua các ngày.
        </small>
      )}
      {excluded > 0 && (
        <small>
          Bỏ qua {excluded} sản phẩm có điểm dưới 4,5/5 hoặc lượt bán tuần giảm.
        </small>
      )}
      {!ranked.length && (
        <small>
          {file
            ? "Hãy cập nhật tệp có số bán hai tuần và ngày kết thúc kỳ."
            : tracked
              ? "Chưa thấy đà tăng đủ mạnh. Mở Tổng quan cùng giờ mỗi ngày để so sánh ba mốc."
              : "Nguồn cần có số bán theo tuần hoặc bộ đếm lượt bán."}
        </small>
      )}
      {ranked.slice(0, 3).map(({ item: { p, rating }, reason }, i) => (
        <button key={p.url} className="desk-pick" onClick={() => view(p.url)}>
          <Photo p={p} compact />
          <span className="min-w-0 grow break-words">
            <b>
              {i + 1}. {p.name}
            </b>
            <small>
              {money(p)} ·{" "}
              {rating == null
                ? "Chưa rõ đánh giá"
                : rating.toLocaleString("vi-VN") + "/5"}
            </small>
            <small className="accent">{reason}</small>
          </span>
        </button>
      ))}
      <details className="mt-2">
        <summary>Cách đọc tín hiệu</summary>
        <small>
          Ưu tiên số bán hai tuần có kỳ kết thúc cách đây 1–7 ngày. Tuần trước
          cần từ 10 lượt, tuần sau tăng ít nhất 5 lượt và 10%. Shopee có đánh
          giá tốt và hoa hồng dương được ưu tiên đối chiếu.
        </small>
        {!file && (
          <small>
            Tín hiệu sớm so tốc độ tăng bộ đếm qua ba ngày liên tiếp, cách nhau
            20–28 giờ. Từ mức 5 lượt/24 giờ, tốc độ phải tăng ít nhất 5 lượt/24
            giờ và 25%. Bộ đếm có thể cập nhật trễ.
          </small>
        )}
        <small>
          Hiện tối đa ba gợi ý. Số liệu do nguồn cung cấp, chưa được xác minh
          độc lập. Hãy kiểm tra nhà bán, giá và điều kiện hoa hồng.
        </small>
      </details>
    </div>
  );
}
