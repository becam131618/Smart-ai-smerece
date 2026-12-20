import { SaveAdProfile, ManageAdProfiles } from "./AdProfileControls";
import { AdColumns } from "./AdColumns";
import { adReport, type AdMapping, type AdReport } from "./adReport";
import { useRef, useState } from "react";
import { adTemplate, readAds, mergeAds, type AdRow } from "./adLedger";
import { vnd } from "./performance";
import type { Props } from "./model";

export function AdImport({ data, save, month }: Props & { month: string }) {
  const picker = useRef<HTMLInputElement>(null);
  const sequence = useRef(0);
  const [source, setSource] = useState<{
    name: string;
    text: string;
    report: AdReport;
    id: number;
  }>();
  const [preview, show] = useState<{
    name: string;
    text: string;
    rows: AdRow[];
    mapping?: AdMapping;
  }>();
  const [chosen, select] = useState<number[]>([]);
  const [busy, loading] = useState(false);
  const [message, tell] = useState("");
  const [limit, more] = useState(12);
  const rows = preview?.rows ?? [];
  const selected = rows.filter((r) => chosen.includes(r.line));
  const safe = rows.filter((r) => r.entry && !r.warning);
  const review = rows.filter((r) => r.warning);
  const total = selected.reduce((sum, r) => sum + r.entry!.amount, 0);
  const outside = selected.filter(
    (r) => !r.entry!.date.startsWith(month),
  ).length;
  function reset() {
    setSource(undefined);
    clearRows();
  }
  function clearRows() {
    show(undefined);
    select([]);
    more(12);
    tell("");
  }
  async function read(file: File) {
    reset();
    loading(true);
    try {
      if (file.size > 2000000) throw Error("Tệp tối đa 2 MB.");
      const text = await file.text();
      const report = adReport(text);
      if (report.standard)
        show({ name: file.name, text, rows: readAds(text, data) });
      else setSource({ name: file.name, text, report, id: ++sequence.current });
    } catch (e) {
      tell((e as Error).message);
    } finally {
      loading(false);
    }
  }
  function commit() {
    if (!preview || !selected.length) return;
    if (!Number.isSafeInteger(total)) return tell("Tổng tiền quá lớn.");
    if (
      !confirm(
        "Ghi " +
          selected.length +
          " khoản quảng cáo, tổng " +
          vnd(total) +
          " vào sổ?",
      )
    )
      return;
    try {
      const expenses = mergeAds(preview.text, data, selected, preview.mapping);
      save({ expenses });
      reset();
      tell(
        "Đã thêm " +
          selected.length +
          " khoản · " +
          vnd(total) +
          (outside ? " · " + outside + " ngoài tháng đang xem" : ""),
      );
    } catch (e) {
      tell((e as Error).message);
    }
  }
  return (
    <details id="ad-import" className="my-4 [overflow-wrap:anywhere]">
      <summary>Nhập chi phí quảng cáo từ CSV</summary>
      <div className="space-y-2">
        <small>
          Tối đa 1.000 dòng, 2 MB. Dùng mã giao dịch duy nhất trong toàn sổ,
          ngày YYYY-MM-DD hoặc DD/MM/YYYY và số tiền đồng nguyên không phân
          cách. Không nhập khoản đã tính trong đơn.
        </small>
        <a
          className="accent inline-flex min-h-11 items-center"
          download="chi-quang-cao.csv"
          href={
            "data:text/csv;charset=utf-8," +
            encodeURIComponent("\uFEFF" + adTemplate + "\r\n")
          }
        >
          Tải mẫu chi quảng cáo
        </a>
        <button
          className="primary w-full min-h-11"
          disabled={busy}
          onClick={() => picker.current?.click()}
        >
          {busy ? "Đang kiểm tra…" : "Chọn tệp chi quảng cáo"}
        </button>
        <input
          ref={picker}
          hidden
          type="file"
          accept=".csv,text/csv"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void read(file);
          }}
        />
        {!source && <ManageAdProfiles data={data} save={save} />}
        {source && (
          <>
            <small>{source.name}</small>
            <AdColumns
              key={source.id}
              profiles={data.adProfiles}
              report={source.report}
              onChange={clearRows}
              check={(mapping) => {
                clearRows();
                try {
                  show({
                    name: source.name,
                    text: source.text,
                    mapping,
                    rows: readAds(source.text, data, undefined, mapping),
                  });
                } catch (e) {
                  tell((e as Error).message);
                }
              }}
            />
            {preview?.mapping && rows.some((r) => r.entry) && (
              <SaveAdProfile
                report={source.report}
                mapping={preview.mapping}
                data={data}
                save={save}
              />
            )}
            {!preview && (
              <button className="min-h-11" onClick={reset}>
                Đóng tệp
              </button>
            )}
          </>
        )}
        {message && <p role="status">{message}</p>}
        {preview && (
          <>
            <small>
              {preview.name} ·{" "}
              {preview.mapping ? "Đã kiểm tra đơn vị" : "Mẫu chuẩn"} · Chỉ ghi
              VND
            </small>
            <b>
              {safe.length} mới · {review.length} cần kiểm tra ·{" "}
              {rows.length - safe.length - review.length} bỏ qua
            </b>
            <small>
              Khoản cần kiểm tra phải chọn từng dòng. Mã giao dịch đã có hoặc
              lặp trong tệp không thể ghi.
            </small>
            <div className="row flex-wrap">
              {!!safe.length && (
                <button
                  className="accent min-h-11"
                  onClick={() =>
                    select([
                      ...new Set([...chosen, ...safe.map((r) => r.line)]),
                    ])
                  }
                >
                  Chọn các khoản mới ({safe.length})
                </button>
              )}
              <button className="min-h-11" onClick={() => select([])}>
                Bỏ chọn
              </button>
              <button className="min-h-11" onClick={reset}>
                Đóng bản xem
              </button>
            </div>
            <div className="max-h-80 overflow-auto">
              {rows.slice(0, limit).map((r) => (
                <div key={r.line} className="border-t border-slate-400/20 py-2">
                  {r.entry ? (
                    <label>
                      <input
                        type="checkbox"
                        aria-label={"Chọn " + r.ref}
                        checked={chosen.includes(r.line)}
                        onChange={(e) =>
                          select(
                            e.target.checked
                              ? [...chosen, r.line]
                              : chosen.filter((i) => i !== r.line),
                          )
                        }
                      />
                      {r.ref} · {r.entry.campaignCode} · {vnd(r.entry.amount)}
                      <small>
                        {r.entry.date} · {r.entry.label}
                      </small>
                      {r.warning && <b className="text-sm">{r.warning}</b>}
                    </label>
                  ) : (
                    <small>
                      Mục {r.line} · {r.ref} · {r.issue}
                    </small>
                  )}
                </div>
              ))}
              {rows.length > limit && (
                <button
                  className="accent min-h-11"
                  onClick={() => more(limit + 25)}
                >
                  Xem thêm dòng
                </button>
              )}
            </div>
            {!!outside && <small>{outside} khoản ngoài tháng đang xem.</small>}
            <button
              className="primary w-full"
              disabled={!selected.length}
              onClick={commit}
            >
              Ghi {selected.length} khoản · {vnd(total)}
            </button>
          </>
        )}
      </div>
    </details>
  );
}
