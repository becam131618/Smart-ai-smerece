import { useState } from "react";
import { summary } from "./backup";
import { seal, transfer, unlock } from "./secureBackup";
import type { Data, Props } from "./model";

type Preview = { local: Data; remote?: Data; revision?: number; at?: number };
export function DeviceSync({
  data,
  save,
  blocked,
}: Props & { blocked: boolean }) {
  const privateSite =
    location.protocol === "https:" && location.hostname.endsWith(".ts.net");
  const [pass, password] = useState("");
  const [token, pair] = useState("");
  const [check, preview] = useState<Preview>();
  const [message, tell] = useState("");
  const [busy, run] = useState(false);
  const ready = pass.trim().length >= 12;
  const fresh = check?.local === data;
  async function action(fn: () => Promise<void>) {
    run(true);
    tell("");
    preview(undefined);
    try {
      await fn();
    } catch (e) {
      tell(
        e instanceof Error &&
          !(e instanceof SyntaxError || e instanceof TypeError)
          ? e.message
          : "Kiểm tra tệp, kết nối và máy chủ riêng.",
      );
    } finally {
      run(false);
    }
  }
  async function download() {
    const snapshot = await seal(data, pass);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(snapshot)], { type: "application/json" }),
    );
    a.download = "smart-ai-" + Date.now() + ".secure.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    tell("Đã tạo tệp mã hóa. Kiểm tra thư mục tải về và giữ mật khẩu riêng.");
  }
  async function read() {
    const result = await transfer(token);
    preview({
      local: data,
      revision: result.revision,
      at: result.at,
      remote: result.snapshot ? await unlock(result.snapshot, pass) : undefined,
    });
  }
  return (
    <section className="mb-4">
      <h2>Đồng bộ và sao lưu mã hóa</h2>
      <p className="my-2">
        {privateSite
          ? "Mở cùng địa chỉ riêng trên cả hai thiết bị. Kiểm tra bản chung trước mỗi lần gửi hoặc nhận."
          : "Trên trang này, dùng tệp mã hóa để chuyển dữ liệu. Đồng bộ qua mạng riêng cần mở cùng địa chỉ HTTPS Tailscale trên điện thoại và laptop."}
      </p>
      <small>
        Chỉ chuyển dữ liệu trong bản sao lưu kinh doanh. Không gộp hai kho. Dữ
        liệu trong trình duyệt vẫn lưu dạng thường. Không thể khôi phục mật khẩu
        đã mất.
      </small>
      <fieldset className="grid min-w-0 grid-cols-1 gap-3 mt-3" disabled={busy}>
        <label>
          Mật khẩu mã hóa riêng
          <input
            type="password"
            autoComplete="off"
            placeholder="Ít nhất 12 ký tự"
            value={pass}
            onChange={(e) => {
              password(e.target.value);
              preview(undefined);
              tell("");
            }}
          />
        </label>
        <button
          className="primary w-full"
          disabled={!ready}
          onClick={() => action(download)}
        >
          Tải sao lưu mã hóa
        </button>
        <label>
          Đọc tệp mã hóa
          <input
            className="w-full min-w-0"
            type="file"
            accept=".secure.json,application/json"
            disabled={!ready}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f)
                void action(async () => {
                  if (f.size > 16100000) throw Error("Tệp quá lớn.");
                  const json = JSON.parse(await f.text());
                  preview({
                    local: data,
                    remote: await unlock(json?.snapshot ?? json, pass),
                  });
                });
            }}
          />
        </label>
        {privateSite && (
          <>
            <label>
              Mã ghép nối từ laptop
              <input
                type="password"
                autoComplete="off"
                autoCapitalize="none"
                value={token}
                onChange={(e) => {
                  pair(e.target.value.trim());
                  preview(undefined);
                  tell("");
                }}
              />
            </label>
            <button
              className="primary w-full"
              disabled={!ready || !token}
              onClick={() => action(read)}
            >
              Kiểm tra bản chung
            </button>
          </>
        )}
        {check && (
          <div className="team-result space-y-2">
            <b>Thiết bị này</b>
            <p>{summary(data)}</p>
            <b>
              {check.revision === undefined
                ? "Tệp mã hóa"
                : check.revision
                  ? "Bản chung số " +
                    check.revision +
                    " · " +
                    new Date(check.at!).toLocaleString("vi-VN")
                  : "Chưa có bản chung"}
            </b>
            {check.remote && <p>{summary(check.remote)}</p>}
            {!fresh ? (
              <p>Dữ liệu thiết bị đã đổi. Hãy kiểm tra lại.</p>
            ) : (
              <>
                {check.remote &&
                JSON.stringify(check.remote) === JSON.stringify(data) ? (
                  <p>Hai bản giống nhau.</p>
                ) : (
                  <>
                    <small>
                      Hãy sao lưu trước khi thay thế. Số lượng giống nhau vẫn có
                      thể khác nội dung.
                    </small>
                    {!blocked && check.remote && (
                      <button
                        className="primary w-full"
                        onClick={() => {
                          if (
                            confirm(
                              "Thay toàn bộ dữ liệu kinh doanh trên thiết bị này bằng bản vừa xem?",
                            )
                          ) {
                            save(check.remote!);
                            preview(undefined);
                            tell("");
                            password("");
                            pair("");
                          }
                        }}
                      >
                        Thay dữ liệu thiết bị này
                      </button>
                    )}
                    {!blocked &&
                      privateSite &&
                      check.revision !== undefined && (
                        <button
                          className="accent w-full"
                          onClick={() => {
                            if (
                              confirm(
                                "Gửi dữ liệu thiết bị này và thay bản chung trên laptop?",
                              )
                            )
                              void action(async () => {
                                const result = await transfer(token, {
                                  revision: check.revision!,
                                  snapshot: await seal(data, pass),
                                });
                                tell(
                                  "Đã lưu bản chung số " +
                                    result.revision +
                                    ". Mở thiết bị kia để nhận.",
                                );
                              });
                          }}
                        >
                          Gửi bản này lên laptop
                        </button>
                      )}
                  </>
                )}
              </>
            )}
          </div>
        )}
      </fieldset>
      <p role="status">{busy ? "Đang xử lý…" : message}</p>
      <a
        className="inline-block py-3"
        target="_blank"
        rel="noreferrer"
        href="https://github.com/becam131618/Smart-ai-smerece/blob/main/PHONE.md"
      >
        Hướng dẫn ghép nối Windows và iPhone ↗
      </a>
    </section>
  );
}
