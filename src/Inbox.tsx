import { Photo, SourceDialog } from "./Photo";
import type { Product } from "./model";
import { useEffect, useState } from "react";
import { today } from "./business";
import { key, autoKey, readPreset } from "./preferences";
import { rank, fetchCatalog, payout } from "./scout";
import { assess } from "./research";
import { money } from "./services";
import { Link } from "./Products";
import type { Props } from "./model";

type Feed = Awaited<ReturnType<typeof fetchCatalog>> & {
  source: string;
  time: number;
};
let latest: Feed | undefined;
const demo = "./demo.json";
function read(k: string) {
  try {
    return localStorage.getItem(k) || "";
  } catch {
    return "";
  }
}
export function Inbox({
  now,
  hunt,
  ...props
}: Props & { now: number; hunt: () => void }) {
  const source = read(key);
  const [auto, enable] = useState(!!source && source === read(autoKey));
  const [trial, tryDemo] = useState(false);
  const url = trial ? demo : auto ? source : "";
  const day = today(now);
  return (
    <section className="my-3 break-words">
      <h2>Sản phẩm chờ duyệt</h2>
      {source ? (
        <>
          <small className="break-all">{source}</small>
          <button
            className="accent block"
            onClick={() => {
              try {
                if (auto) {
                  localStorage.removeItem(autoKey);
                  latest = undefined;
                } else localStorage.setItem(autoKey, source);
                enable(!auto);
                tryDemo(false);
              } catch {
                alert("Không lưu được tùy chọn trên thiết bị.");
              }
            }}
          >
            {auto ? "Tắt quét trên Tổng quan" : "Bật quét trên Tổng quan"}
          </button>
          <small>
            Quét khi mở Tổng quan, dùng lại kết quả trong ngày ở cùng phiên. Tải
            lại trang sẽ quét lại.
          </small>
        </>
      ) : (
        <p>
          Vào Săn hàng, quét danh mục công khai rồi chọn Tự quét khi mở để thiết
          lập nguồn.
        </p>
      )}
      {!auto && (
        <button className="accent" onClick={() => tryDemo(!trial)}>
          {trial ? "Đóng danh sách mẫu" : "Thử duyệt 3 mẫu"}
        </button>
      )}
      {url && (
        <Queue
          key={JSON.stringify([url, day])}
          url={url}
          day={day}
          {...props}
        />
      )}
      <button className="accent block" onClick={hunt}>
        Nguồn và bộ lọc
      </button>
    </section>
  );
}
function Queue({ data, save, url, day }: Props & { url: string; day: string }) {
  const [finding, find] = useState<Product>();
  const [feed, set] = useState<Feed>();
  const [error, fail] = useState(false);
  const [retry, refresh] = useState(0);
  const [skip, hide] = useState<string[]>([]);
  const [preset] = useState(readPreset);
  useEffect(() => {
    if (!retry && latest?.source === url && today(latest.time) === day) {
      set(latest);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    let alive = true;
    fetchCatalog(url, ctrl.signal)
      .then((result) => {
        if (!alive) return;
        const fresh = { ...result, time: Date.now(), source: url };
        latest = fresh;
        set(fresh);
      })
      .catch(() => {
        if (alive) fail(true);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      alive = false;
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [url, day, retry]);
  const demoMode = url === demo;
  const items = rank(
    feed?.items ?? [],
    data.products,
    demoMode ? "" : preset.q,
    demoMode ? 0 : Number(preset.max),
    demoMode ? 0 : Number(preset.min),
    preset.order,
  ).filter((p) => !skip.includes(p.code));
  return (
    <div className="mt-2">
      {finding && feed && (
        <SourceDialog
          p={finding}
          close={() => find(undefined)}
          apply={(item) =>
            set({
              ...feed,
              items: feed.items.map((p) => (p.code === item.code ? item : p)),
            })
          }
        />
      )}
      {feed ? (
        <>
          <b>
            {demoMode ? "Mô phỏng" : "Theo bộ lọc đã lưu"} · {items.length} chờ
            duyệt
          </b>
          <small className="block">
            Quét lúc {new Date(feed.time).toLocaleTimeString("vi-VN")} ·{" "}
            {feed.invalid} dòng lỗi hoặc trùng
          </small>
          {items.slice(0, 3).map((p) => {
            const amount = payout(p);
            return (
              <div className="border-t border-slate-400/20 py-3" key={p.code}>
                <div className="with-photo">
                  <Photo p={p} onFind={find} />
                  <b>{p.name}</b>
                </div>
                <small className="block">
                  {p.code} · {money(p)} ·{" "}
                  {p.origin === "Mẫu" || p.research?.sample
                    ? "Mẫu"
                    : "Nguồn ngoài"}
                </small>
                <p>
                  {p.research
                    ? assess(p.research).total + "/100"
                    : "Chưa chấm điểm"}{" "}
                  ·{" "}
                  {amount < 0
                    ? "Thiếu hoa hồng"
                    : "Ước tính " + amount.toLocaleString("vi-VN") + " ₫/đơn"}
                </p>
                <Link p={p} />
                <div className="row mt-2">
                  <button
                    className="primary"
                    onClick={() =>
                      save({
                        products: [
                          { ...p, affiliate: undefined },
                          ...data.products,
                        ],
                      })
                    }
                  >
                    Duyệt vào kho
                  </button>
                  <button onClick={() => hide([...skip, p.code])}>
                    Tạm ẩn
                  </button>
                </div>
              </div>
            );
          })}
          {skip.length > 0 && (
            <button onClick={() => hide([])}>Hiện lại {skip.length} mục</button>
          )}
        </>
      ) : (
        <p role="status">
          {error
            ? "Không đọc được nguồn. Kiểm tra mạng và quyền truy cập."
            : "Đang quét nguồn…"}
        </p>
      )}
      {(feed || error) && (
        <button
          className="accent"
          onClick={() => {
            set(undefined);
            fail(false);
            hide([]);
            refresh(retry + 1);
          }}
        >
          Quét lại ngay
        </button>
      )}
    </div>
  );
}
