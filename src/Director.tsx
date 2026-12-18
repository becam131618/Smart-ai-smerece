import { Photo } from "./Photo";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { type Props } from "./model";
import { localDirector, execute, type Plan } from "./director";
import { money } from "./services";

export function Director({
  analyzeRef,
  data,
  save,
  go,
  query,
  type,
}: {
  analyzeRef: React.RefObject<HTMLButtonElement | null>;
  query: string;
  type: (s: string) => void;
  go: (page: number, id?: string, code?: string) => void;
} & Props) {
  const [preview, set] = useState<Plan>();
  const [notice, tell] = useState("");
  const last = data.commands[0];
  const context = data.products.find(
    (p) => p.code === last?.code && p.name === last.name,
  );
  const example = data.products[0]?.code;
  async function analyze(text: string) {
    tell("");
    set(undefined);
    try {
      set(await localDirector.plan(text, data.products, context?.code));
    } catch (err) {
      tell((err as Error).message);
    }
  }
  return (
    <section className="mt-4">
      <div className="row">
        <h2 className="flex gap-2 items-center">
          <Sparkles />
          Trợ lý điều hành
        </h2>
        <span className="tag s2">Quy tắc cục bộ</span>
      </div>
      <p className="my-2">
        Nhập lệnh ở ô giao việc phía trên rồi chọn Phân tích lệnh. Trợ lý dùng
        dữ liệu kho và mẫu văn bản trên thiết bị.
      </p>
      {context && (
        <small>
          Đang nhớ {context.code} · {context.name}. Có thể dùng “mẫu này” trong
          lệnh tiếp theo.
        </small>
      )}
      <div className="flex flex-wrap gap-2 mt-3">
        <button
          ref={analyzeRef}
          className="primary"
          onClick={() => analyze(query)}
        >
          Phân tích lệnh
        </button>
        {example && (
          <button
            className="accent"
            onClick={() => {
              const s = "Lập chiến dịch Facebook và TikTok cho " + example;
              type(s);
              analyze(s);
            }}
          >
            Thử chiến dịch {example}
          </button>
        )}
      </div>
      {preview && query.trim() === preview.query && (
        <div className="mt-4 space-y-3">
          <Photo p={preview.product} />
          <b>
            {preview.product.code} · {preview.product.name} ·{" "}
            {money(preview.product)} ·{" "}
            {preview.product.origin ?? "Chưa rõ nguồn"}
          </b>
          {preview.steps.length === 7 && (
            <div className="team-next">
              <b>Duyệt lần lượt theo sản phẩm</b>
              <small>
                Xem quy trình Facebook và TikTok của cả đội. Bạn duyệt từng bước
                trước khi chuyển việc.
              </small>
              <button
                className="primary w-full mt-2"
                onClick={() => go(1, undefined, preview.product.code)}
              >
                {data.teams.some((t) => t.product.code === preview.product.code)
                  ? "Tiếp tục quy trình"
                  : "Xem quy trình 7 nhân viên"}
              </button>
            </div>
          )}
          <h3>Giao việc đồng thời</h3>
          {preview.steps.map((s) => (
            <div className="rounded-xl bg-teal-500/10 p-3" key={s.agent}>
              <b>
                {data.agents[s.agent].name} · {s.title}
              </b>
              {!data.agents[s.agent].active && <strong> (Tạm dừng)</strong>}
              <p>{s.result}</p>
            </div>
          ))}
          <small>
            Tạo {preview.steps.length} nhiệm vụ chờ duyệt và{" "}
            {preview.drafts.length} bản nháp. Không giao dịch hay đăng bài.
          </small>
          <div className="row">
            <button onClick={() => set(undefined)}>Hủy</button>
            <button
              className="primary"
              onClick={() => {
                try {
                  save(execute(preview, data));
                  type("");
                  set(undefined);
                  tell(
                    "Đã chuyển kết quả vào Văn phòng AI." +
                      (preview.drafts.length
                        ? " Mở Xưởng nội dung để duyệt bài."
                        : ""),
                  );
                } catch (err) {
                  tell((err as Error).message);
                }
              }}
            >
              Xác nhận giao việc
            </button>
          </div>
        </div>
      )}
      <p role="status" className="my-2">
        {notice}
      </p>
      {last && (
        <>
          <div className="row">
            <button className="accent" onClick={() => go(1)}>
              Văn phòng AI
            </button>
            <button className="accent" onClick={() => go(4)}>
              Xưởng nội dung
            </button>
          </div>
          <details>
            <summary>Lịch sử lệnh ({data.commands.length})</summary>
            {data.commands.map((c, i) => (
              <div key={i} className="my-3">
                <b>{c.query}</b>
                <small>
                  {c.time} · {c.code} ·{" "}
                  {
                    data.tasks.filter(
                      (t) => c.tasks.includes(t.id) && t.stage === "Hoàn thành",
                    ).length
                  }
                  /{c.tasks.length} nhiệm vụ hoàn thành
                </small>
              </div>
            ))}
            <button
              onClick={() => {
                if (
                  confirm(
                    "Xóa lịch sử lệnh và ngữ cảnh? Nhiệm vụ và bản nháp vẫn được giữ.",
                  )
                ) {
                  save({ commands: [] });
                  set(undefined);
                  tell("");
                }
              }}
            >
              Xóa lịch sử lệnh
            </button>
          </details>
        </>
      )}
    </section>
  );
}
