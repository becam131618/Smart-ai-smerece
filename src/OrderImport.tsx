import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import {
  mergeOrders,
  previewOrders,
  orderTemplate,
  type Entry,
  readReport,
  fieldKeys,
  type ReportFile,
} from "./shopeeOrders";
import type { Props } from "./model";
const money = (n: number) => n.toLocaleString("vi-VN") + " ₫";
export function OrderImport({
  data,
  save,
  reset,
}: Props & { reset: () => void }) {
  const [file, setFile] = useState<ReportFile>();
  const [entries, show] = useState<Entry[]>([]);
  const [selected, choose] = useState<string[]>([]);
  const [limit, more] = useState(10);
  const [message, tell] = useState("");
  const [busy, read] = useState(false);
  const [onlyIssues, filter] = useState(false);
  const issues = entries.filter((e) => e.issue);
  const fresh = entries.filter((e) => e.next && !e.old);
  const picked = entries.filter((e) => selected.includes(e.ref) && e.next);
  const visible = onlyIssues ? issues : entries;
  const difference = picked.reduce(
    (n, e) =>
      n +
      (e.next?.status === "Hoàn tất" ? e.next.commission : 0) -
      (e.old?.status === "Hoàn tất" ? e.old.commission : 0),
    0,
  );
  function inspect(input: ReportFile) {
    try {
      show(previewOrders(input, data.products, data.orders));
      tell("");
      filter(false);
      more(10);
      choose([]);
    } catch (e) {
      tell(e instanceof Error ? e.message : "Kiểm tra cột báo cáo.");
    }
  }
  function clear() {
    setFile(undefined);
    show([]);
    choose([]);
    more(10);
    filter(false);
    tell("");
  }
  function apply() {
    try {
      const orders = mergeOrders(data.orders, picked);
      if (
        !confirm(
          "Ghi " +
            picked.length +
            " đơn đã đối chiếu vào sổ? Thay đổi hoa hồng ghi nhận " +
            money(difference) +
            ". Chưa đánh dấu nhận tiền.",
        )
      )
        return;
      save({ orders });
      reset();
      clear();
      tell(
        "Đã đưa " +
          picked.length +
          " đơn vào sổ trên màn hình. Kiểm tra trạng thái lưu trên thiết bị.",
      );
    } catch (e) {
      tell((e as Error).message);
    }
  }
  return (
    <section className="order-import">
      <details>
        <summary>
          <FileSpreadsheet className="inline mr-2" />
          Nhập báo cáo Shopee Affiliate
        </summary>
        <div className="grid grid-cols-1 gap-3 mt-3">
          <small>
            Đọc CSV trên thiết bị, tối đa 5 MB và 1.000 dòng. Chỉ dùng báo cáo
            thực của bạn. Bỏ thông tin khách hàng và các cột riêng tư trước khi
            nhập.
          </small>
          <details>
            <summary>Cách chuẩn bị báo cáo</summary>
            <p>
              Xuất báo cáo từ tài khoản Affiliate nếu được hỗ trợ. Dùng một dòng
              tổng cho mỗi đơn, ngày đặt dạng DD/MM/YYYY hoặc YYYY-MM-DD và số
              đồng nguyên không phân cách. Shop ID và Item ID là tùy chọn, dùng
              cùng nhau để ghép kho. Thêm cột Mã chiến dịch hoặc Campaign Code
              khi có mã theo dõi chính xác. Không suy đoán mã từ tên sản phẩm.
            </p>
            <p>
              Dùng trạng thái hoa hồng do sàn xác nhận (Chờ xác nhận, Hoàn tất,
              Đã hủy, Hoàn trả). Đơn giao thành công chưa chắc đã được duyệt hoa
              hồng. Chỉ chọn Hoàn tất khi đã đối soát.
            </p>
            <a
              href="https://affiliate.shopee.vn/"
              rel="noreferrer"
              target="_blank"
            >
              Mở Shopee Affiliate ↗
            </a>
          </details>
          <a
            download="bao-cao-shopee.csv"
            href={
              "data:text/csv;charset=utf-8," +
              encodeURIComponent(
                "\uFEFF" + orderTemplate + ",Mã chiến dịch\r\n",
              )
            }
          >
            Tải mẫu CSV trống
          </a>
          <label>
            Chọn báo cáo CSV
            <input
              type="file"
              disabled={busy}
              className="block w-full min-w-0"
              accept=".csv,text/csv"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                clear();
                read(true);
                try {
                  if (!/\.csv$/i.test(f.name) || f.size > 5000000)
                    throw Error("Chọn tệp CSV tối đa 5 MB.");
                  const text = await f.text();
                  if (text.includes("\uFFFD"))
                    throw Error("Hãy lưu tệp dạng CSV UTF-8.");
                  const parsed = readReport(text);
                  setFile(parsed);
                  inspect(parsed);
                } catch (err) {
                  tell(
                    err instanceof Error ? err.message : "Không đọc được tệp.",
                  );
                } finally {
                  read(false);
                }
              }}
            />
          </label>
          {file && (
            <details open={!entries.length || undefined}>
              <summary>Đối chiếu cột báo cáo</summary>
              <small>
                Tên cột hiển thị không dấu. Chọn số tiền hoa hồng bằng đồng,
                không chọn tỷ lệ hoặc trạng thái giao hàng. Shop ID và Item ID
                được nhận diện riêng.
              </small>
              <div className="grid gap-2 mt-3">
                {fieldKeys.map((key, i) => (
                  <label key={key}>
                    {orderTemplate.split(",")[i]}
                    <select
                      value={file.fields[key]}
                      onChange={(e) => {
                        const updated = {
                          ...file,
                          fields: { ...file.fields, [key]: e.target.value },
                        };
                        clear();
                        setFile(updated);
                      }}
                    >
                      <option value="">Chọn cột</option>
                      {file.keys
                        .filter((k) => k && k !== "shop id" && k !== "item id")
                        .map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                    </select>
                  </label>
                ))}
                <button className="accent" onClick={() => inspect(file)}>
                  Xem trước theo cột đã chọn
                </button>
                {!entries.length && <button onClick={clear}>Hủy nhập</button>}
              </div>
            </details>
          )}
          {busy && <p role="status">Đang đọc báo cáo…</p>}
          {message && <p role="status">{message}</p>}
          {entries.length > 0 && (
            <>
              <b>
                {fresh.length} mới ·{" "}
                {entries.length - fresh.length - issues.length} thay đổi ·{" "}
                {issues.length} bỏ qua
              </b>
              <small>
                Chưa ghi vào sổ. Đối chiếu mã đơn, sản phẩm, giá và hoa hồng.
                Đơn thay đổi phải chọn riêng.
              </small>
              {!!fresh.length && (
                <button
                  className="accent"
                  onClick={() =>
                    choose([
                      ...new Set([...selected, ...fresh.map((e) => e.ref)]),
                    ])
                  }
                >
                  Chọn tất cả đơn mới
                </button>
              )}
              {!!issues.length && (
                <button
                  onClick={() => {
                    filter(!onlyIssues);
                    more(10);
                  }}
                >
                  {onlyIssues ? "Hiện tất cả" : "Chỉ xem dòng bỏ qua"}
                </button>
              )}
              {visible.slice(0, limit).map((e) => (
                <div
                  key={e.line}
                  className="rounded-xl bg-teal-500/10 p-3 break-words"
                >
                  <b>
                    Mục {e.line} · {e.ref}
                  </b>
                  {e.issue ? (
                    <p>{e.issue}</p>
                  ) : (
                    e.next && (
                      <>
                        <p>
                          {e.next.item} · {e.next.date}
                          {e.next.campaignCode && (
                            <small>Chiến dịch {e.next.campaignCode}</small>
                          )}
                          {e.next.productId && (
                            <small>
                              {e.next.productId}{" "}
                              {e.next.variantId &&
                                " · Phân loại " + e.next.variantId}
                            </small>
                          )}
                        </p>
                        {e.reported !== e.next.item && (
                          <small>Tên trong tệp · {e.reported}</small>
                        )}
                        <p>Giá trị đơn · {money(e.next.amount)}</p>
                        {e.old && (
                          <small>
                            Trong sổ · {e.old.status} ·{" "}
                            {money(e.old.commission)}
                          </small>
                        )}
                        <p>
                          Hoa hồng · {e.next.status} ·{" "}
                          {money(e.next.commission)}
                        </p>
                        <label>
                          <input
                            type="checkbox"
                            checked={selected.includes(e.ref)}
                            onChange={(ev) =>
                              choose(
                                ev.target.checked
                                  ? [...selected, e.ref]
                                  : selected.filter((ref) => ref !== e.ref),
                              )
                            }
                          />{" "}
                          {e.old ? "Cập nhật" : "Thêm"} {e.ref}
                        </label>
                      </>
                    )
                  )}
                </div>
              ))}
              {visible.length > limit && (
                <button className="accent" onClick={() => more(limit + 10)}>
                  Xem tiếp ({visible.length - limit})
                </button>
              )}
              <p>Thay đổi hoa hồng ghi nhận · {money(difference)}</p>
              <small>
                Không tự ghi nhận tiền đã nhận. Bổ sung chi phí khi có đủ chứng
                từ.
              </small>
              <button
                disabled={!picked.length}
                className="primary"
                onClick={apply}
              >
                Ghi {picked.length} đơn vào sổ
              </button>
              <button onClick={clear}>Hủy nhập</button>
            </>
          )}
        </div>
      </details>
    </section>
  );
}
