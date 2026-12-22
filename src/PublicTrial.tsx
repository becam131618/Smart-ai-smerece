import { ShortSource } from "./ShortSource";
import { listingAddress } from "./shopeePage";
import { parseRequest } from "./discovery";
import { useState } from "react";
import {
  searchAddress,
  type PublicMarket,
  type TrialRequest,
} from "./publicMarket";
export type Trial = (request: TrialRequest) => Promise<void>;
export function PublicTrial({
  initialTerm,
  market,
  trial,
}: {
  initialTerm?: string;
  market: PublicMarket;
  trial: Trial;
}) {
  const [keyword, setKeyword] = useState(initialTerm ?? "tai nghe");
  const [address, setAddress] = useState("");
  const listing = listingAddress(market, address);
  const [error, fail] = useState("");
  const [files, setFiles] = useState<Partial<Record<PublicMarket, File>>>({});
  async function read(request: TrialRequest) {
    fail("");
    try {
      await trial(request);
    } catch (e) {
      fail(e instanceof Error ? e.message : "Không đọc được trang.");
    }
  }
  let term = "";
  try {
    term = parseRequest(keyword).term;
  } catch {
    /* Show validation errors on submit. */
  }
  const [open, toggle] = useState(false);
  return (
    <details
      id="public-trial"
      className="team-result scroll-mt-20"
      onToggle={(e) => {
        toggle(e.currentTarget.open);
        if (!e.currentTarget.open) setFiles({});
      }}
    >
      <summary>Thử {market} không cần Affiliate</summary>
      {open && (
        <div className="grid gap-3 mt-3 min-w-0">
          <label>
            Từ khóa trên {market}
            <input
              placeholder="Ví dụ tai nghe dưới 500k"
              value={keyword}
              maxLength={120}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="primary"
            disabled={!keyword.trim()}
            onClick={() => void read({ market, keyword })}
          >
            Thử đọc trang công khai
          </button>
          <button
            className="accent"
            type="button"
            disabled={!keyword.trim()}
            onClick={() => void read({ market: "both", keyword })}
          >
            Tìm trên Shopee và Lazada
          </button>
          <small>
            Thử “tai nghe dưới 500k”. Chỉ gửi tên mặt hàng đến sàn đã chọn hoặc
            cả hai sàn. Giá được lọc trên máy. Kết quả tạm thời không thay danh
            mục đã lưu.
          </small>
          <details>
            <summary>Thử một liên kết {market}</summary>
            <div className="grid gap-2 min-w-0 mt-2">
              <label>
                Liên kết sản phẩm {market}
                <input
                  type="url"
                  maxLength={4096}
                  autoComplete="off"
                  placeholder="https://…"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    fail("");
                  }}
                />
              </label>
              {address.trim() && !listing && (
                <small>Hãy dán một liên kết HTTPS của sản phẩm đúng sàn.</small>
              )}
              {listing && (
                <>
                  <a href={listing.url} target="_blank" rel="noreferrer">
                    Mở sản phẩm trên {market} ↗
                  </a>
                  {listing.short ? (
                    <>
                      <small>
                        Đây là liên kết rút gọn. Mở trong Safari, sao chép địa
                        chỉ đầy đủ sau khi chuyển trang và dán lại vào ô trên.
                        Nếu chỉ mở được ứng dụng, hãy thử bản lưu trang công
                        khai trong Safari.
                      </small>
                      <ShortSource
                        key={listing.url}
                        short={listing.url}
                        market={market}
                        archive={(file, p) =>
                          read({ market, keyword: "", file, address: p.url })
                        }
                      />
                    </>
                  ) : (
                    <>
                      <button
                        className="primary"
                        type="button"
                        onClick={() =>
                          void read({
                            market,
                            keyword: "",
                            address: listing.url,
                          })
                        }
                      >
                        Đọc đúng sản phẩm này
                      </button>
                      <small>
                        Chỉ gửi địa chỉ trang gốc, bỏ tham số theo dõi. Nếu sàn
                        chặn đọc, chọn bản lưu của sản phẩm bên dưới.
                      </small>
                      <label>
                        Đối chiếu bản lưu với liên kết
                        <input
                          type="file"
                          accept=".webarchive,.html,.htm"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file)
                              void read({
                                market,
                                keyword: "",
                                address: listing.url,
                                file,
                              });
                          }}
                        />
                      </label>
                    </>
                  )}
                </>
              )}
            </div>
          </details>
          {error && <p role="alert">{error}</p>}
          {term &&
            (["Shopee", "Lazada"] as const).map((name) => (
              <a
                key={name}
                href={searchAddress(name, term)}
                target="_blank"
                rel="noreferrer"
              >
                Mở kết quả trên {name} ↗
              </a>
            ))}
          <details>
            <summary>Dán nhiều sản phẩm từ {market}</summary>
            <small>
              Trên trang công khai, chọn vùng có ảnh, tên, giá và liên kết sản
              phẩm rồi sao chép. Nhấn giữ ô bên dưới và chọn Dán. Nếu trình
              duyệt chỉ sao chép chữ, hãy dùng bản lưu Safari.
            </small>
            <textarea
              className="min-h-20"
              aria-label={"Dán sản phẩm " + market}
              value=""
              placeholder="Dán nội dung từ trang sản phẩm"
              onChange={() => {}}
              onPaste={(e) => {
                e.preventDefault();
                void read({
                  market,
                  keyword: "",
                  pasted: e.clipboardData.getData("text/html"),
                });
              }}
            />
            <small>
              Chỉ đọc khi bạn dán. Nội dung được xử lý trên thiết bị, ảnh tải từ
              sàn. Không dán trang tài khoản.
            </small>
          </details>
          <small>
            Trên Safari, chờ hiện giá và ảnh, chọn Chia sẻ → Tùy chọn → Kho lưu
            trữ web (nếu có) → Lưu vào Tệp. Chỉ chọn trang công khai. Ứng dụng
            đọc bản lưu trên thiết bị.
          </small>
          <label>
            Đọc bản lưu {market}
            <input
              type="file"
              accept=".webarchive,.html,.htm"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void read({ market, keyword: "", file });
              }}
            />
          </label>
          <details>
            <summary>So sánh hai bản lưu Safari</summary>
            <div className="grid gap-2 mt-2 min-w-0">
              <small>
                Chọn hai trang cùng loại hàng. Mỗi tệp được đọc trên thiết bị.
              </small>
              {(["Shopee", "Lazada"] as const).map((name) => (
                <label key={name}>
                  Trang {name}
                  <input
                    type="file"
                    accept=".webarchive,.html,.htm"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      setFiles((old) => ({ ...old, [name]: file }));
                    }}
                  />
                </label>
              ))}
              <button
                className="primary"
                type="button"
                disabled={!files.Shopee || !files.Lazada}
                onClick={() => {
                  if (files.Shopee && files.Lazada)
                    void read({
                      market: "both",
                      keyword: "",
                      files: { Shopee: files.Shopee, Lazada: files.Lazada },
                    });
                }}
              >
                Đọc hai bản lưu
              </button>
            </div>
          </details>
          <small>
            Kiểm tra lại giá và phân loại tại sàn. Chưa xác minh hoa hồng hay xu
            hướng bán.
          </small>
        </div>
      )}
    </details>
  );
}
