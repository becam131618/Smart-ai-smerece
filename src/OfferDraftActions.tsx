import { offerFormats, type OfferFormat } from "./offerDraft";

export function OfferDraftActions({
  choose,
}: {
  choose?: (format: OfferFormat) => void;
}) {
  return (
    <details className="mt-2">
      <summary>Lưu kho và tạo bản nháp</summary>
      <small>
        Chọn mẫu để mở trong Xưởng nội dung. Bạn duyệt trước khi sử dụng. Không
        tự đăng bài.
      </small>
      <div className="grid gap-2 mt-2">
        {offerFormats.map((format) => (
          <button
            key={format}
            className="primary w-full"
            type={choose ? "button" : "submit"}
            value={format}
            onClick={choose ? () => choose(format) : undefined}
          >
            {format}
          </button>
        ))}
      </div>
    </details>
  );
}
