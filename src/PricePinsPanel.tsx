import { useState, useEffect } from "react";
import { loadPins, savePin, pinOf, type PricePin } from "./pricePins";
import type { Product } from "./model";
import type { Trial } from "./PublicTrial";
import { Photo } from "./Photo";
import { money } from "./services";

export function usePricePins() {
  const [pins, set] = useState<PricePin[]>([]);
  const [pending, wait] = useState(true);
  const [error, fail] = useState("");
  useEffect(() => {
    loadPins()
      .then(set)
      .catch(() => fail("Không đọc được mốc giá đã lưu."))
      .finally(() => wait(false));
  }, []);
  async function change(p: Product, remove = false) {
    wait(true);
    fail("");
    try {
      set(await savePin(pinOf(p, Date.now()), remove));
    } catch (e) {
      fail(
        e instanceof Error && e.message.startsWith("Đã đủ")
          ? e.message
          : "Không lưu được mốc giá trên thiết bị.",
      );
    } finally {
      wait(false);
    }
  }
  return { pins, pending, error, change };
}
export type PinState = ReturnType<typeof usePricePins>;
export function PricePinsPanel({
  state,
  busy,
  trial,
  notice,
}: {
  state: PinState;
  busy: boolean;
  trial: Trial;
  notice: (message: string) => void;
}) {
  const { pins, pending, error, change } = state;
  if (!pins.length) return error ? <p role="alert">{error}</p> : null;
  async function check() {
    try {
      await trial({ market: "both", keyword: "", pins });
    } catch (e) {
      notice(e instanceof Error ? e.message : "Không kiểm tra được giá.");
    }
  }
  return (
    <details className="team-result">
      <summary>Giá đang theo dõi · {pins.length}/5</summary>
      <div className="grid gap-3 mt-2 min-w-0">
        <small>
          Giá lúc lưu trên thiết bị. Kiểm tra cả danh sách sẽ đọc lại các liên
          kết công khai, không dùng tài khoản Affiliate. Mốc cũ được giữ để so
          sánh.
        </small>
        <button
          type="button"
          className="primary"
          disabled={busy || pending}
          onClick={check}
        >
          Kiểm tra lại giá cả danh sách
        </button>
        {error && <p role="alert">{error}</p>}
        {pins.map(({ p, at }) => (
          <div className="with-photo" key={p.code}>
            <Photo p={p} compact />
            <div className="min-w-0 break-words">
              <a href={p.url} target="_blank" rel="noreferrer">
                {p.name} ↗
              </a>
              <small>
                {p.code} · {new Date(at).toLocaleString("vi-VN")}
              </small>
              <b>{money(p)}</b>
              <button
                type="button"
                className="accent min-h-11"
                disabled={busy || pending}
                onClick={() => {
                  notice("");
                  void change(p, true);
                }}
              >
                Bỏ theo dõi
              </button>
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}
