import { sourceHealth } from "./sourceFreshness";
import type { Watch } from "./watch";

export function PeriodStatus({ watch, now }: { watch: Watch; now: number }) {
  const rows = sourceHealth(watch, now);
  return (
    <div className="my-3 space-y-2" id="period-status">
      <h3 className="font-bold">Độ mới của số bán</h3>
      <small>
        Chỉ tính kỳ kết thúc từ 1 đến 7 ngày trước theo giờ Việt Nam. Quét lại
        không làm mới kỳ bán.
      </small>
      {rows.map(
        ({
          name,
          label,
          usable,
          periods: p,
          outdated,
          undated,
          missingRate,
          at,
          previous,
        }) => (
          <div className="rounded-xl p-3 bg-slate-400/10" key={name}>
            <b>
              {name} · {label}
            </b>
            {at && (
              <small>
                Lần đọc thành công ·{" "}
                {new Date(at).toLocaleString("vi-VN", {
                  timeZone: "Asia/Ho_Chi_Minh",
                })}{" "}
                (giờ Việt Nam)
              </small>
            )}
            {previous && (
              <small>
                So với{" "}
                {new Date(previous).toLocaleString("vi-VN", {
                  timeZone: "Asia/Ho_Chi_Minh",
                })}
              </small>
            )}
            {usable ? (
              <>
                <small>
                  {p.fresh}/{p.total} mục có kỳ bán còn mới
                </small>
                {outdated > 0 && (
                  <small className="font-bold">
                    {outdated} mục bị loại khỏi ưu tiên bán do quá 24 giờ hoặc
                    sai mốc cập nhật.
                  </small>
                )}
                {undated > 0 && (
                  <small>{undated} mục chưa rõ giờ cập nhật của nguồn.</small>
                )}
                {missingRate > 0 && (
                  <small>
                    {missingRate} mục thiếu tỷ lệ hoa hồng từ nguồn.
                  </small>
                )}
                {p.fresh < p.total && (
                  <small>
                    {[
                      p.old && p.old + " kỳ cũ",
                      p.unfinished && p.unfinished + " kỳ chưa kết thúc",
                      p.missing && p.missing + " thiếu số bán tuần",
                      p.expired && p.expired + " ưu đãi hết hạn",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                )}
              </>
            ) : (
              <small>Tạm loại nguồn này khỏi gợi ý ưu tiên bán.</small>
            )}
          </div>
        ),
      )}
      {rows.some((r) => r.attention) && (
        <small>
          {watch.config.mode === "file"
            ? "Nhập tệp có kỳ bán mới hơn."
            : "Kiểm tra dữ liệu bên cung cấp rồi quét lại."}{" "}
          {watch.config.mode === "feeds" && (
            <a href="#nguon-san" className="min-h-11">
              Kiểm tra danh mục theo sàn →
            </a>
          )}
        </small>
      )}
    </div>
  );
}
