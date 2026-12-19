import { DeviceSync } from "./DeviceSync";
import { backupFile, summary } from "./backup";
import { services, schema, type Props } from "./model";
export function Settings({
  data,
  save,
  blocked,
}: Props & { blocked: boolean }) {
  return (
    <>
      <section className="mb-4">
        <h2>Kết nối nguồn hàng</h2>
        <p>
          Chọn Shopee, Lazada, TikTok Shop hoặc Droppii. Kiểm tra danh mục và
          ảnh trước khi theo dõi.
        </p>
        <a className="min-h-11 items-center" href="#nguon-san">
          Mở trung tâm nguồn hàng →
        </a>
      </section>
      <DeviceSync blocked={blocked} data={data} save={save} />
      <section className="mb-4">
        <h2>Cài trên điện thoại</h2>
        <p>
          Trên iPhone, mở trang bằng Safari, chọn Chia sẻ rồi Thêm vào Màn hình
          chính. Trên Android, mở trình đơn Chrome và chọn Cài đặt ứng dụng.
        </p>
        <small>
          Hãy xuất bản sao lưu trước khi chuyển sang biểu tượng mới. Dữ liệu có
          thể tách riêng giữa các trình duyệt. Quét nguồn trực tuyến cần có
          mạng.
        </small>
      </section>
      <section>
        <h2>Dữ liệu trên thiết bị</h2>
        <p>
          Sao lưu gồm kho và ảnh sản phẩm, lịch sử lệnh, quy trình bàn giao,
          khách hàng, đơn hàng, bản nháp, lịch mô phỏng, nhiệm vụ, nhân viên và
          cấu hình. Không bao gồm cuộc tư vấn thử, lối tắt, bộ lọc, nguồn tự
          quét, mốc Shopee và trạng thái đăng ký Affiliate. Với ảnh từ nguồn
          ngoài, tệp chỉ lưu đường dẫn. Tệp chưa mã hóa, chỉ lưu ở nơi riêng tư.
        </p>
        <p className="my-2 break-words">{summary(data)}</p>
        <p>
          Trên iPhone, chọn Lưu vào Tệp trong bảng chia sẻ hoặc tải tệp bằng
          Xuất sao lưu. Kiểm tra tệp trong ứng dụng Tệp.
        </p>
        <button
          className="primary my-4"
          onClick={() => {
            const link = document.createElement("a");
            const file = backupFile(data);
            link.href = URL.createObjectURL(file);
            link.download = file.name;
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 5000);
          }}
        >
          Xuất sao lưu
        </button>
        {typeof navigator.canShare === "function" &&
          navigator.canShare({
            files: [
              new File(["{}"], "test.json", { type: "application/json" }),
            ],
          }) && (
            <button
              className="accent w-full mb-3"
              onClick={async () => {
                try {
                  await navigator.share({ files: [backupFile(data)] });
                } catch (e) {
                  if (!(e instanceof DOMException && e.name === "AbortError"))
                    alert("Hãy dùng Xuất sao lưu để tải tệp.");
                }
              }}
            >
              Mở bảng chia sẻ để lưu vào Tệp
            </button>
          )}
        <label>
          Nhập sao lưu JSON
          <input
            type="file"
            disabled={blocked}
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                const next = schema.parse(JSON.parse(await file.text()));
                if (
                  confirm(
                    "Hiện tại · " +
                      summary(data) +
                      "\n\nTrong tệp · " +
                      summary(next) +
                      "\n\nThay toàn bộ dữ liệu hiện tại? Hai kho sẽ không được gộp.",
                  )
                )
                  save(next);
              } catch {
                alert("Tệp không hợp lệ. Giữ nguyên dữ liệu.");
              }
            }}
          />
        </label>
      </section>
      <section className="mb-4">
        <details>
          <summary>AI trên laptop Windows</summary>
          <p>
            Chạy Ollama cục bộ và mở chế độ điện thoại trên laptop. Kết nối hai
            thiết bị qua Tailscale, sau đó mở đúng địa chỉ HTTPS hiện trên
            laptop bằng Safari.
          </p>
          <p>
            Trong Xưởng nội dung, tạo bản nháp rồi nhập mã ghép nối để biên tập.
            Mã được giữ trong bộ nhớ đến khi tải lại. Mỗi địa chỉ có kho riêng.
            Sao lưu trước khi chuyển.
          </p>
          <a
            href="https://github.com/becam131618/Smart-ai-smerece/blob/main/PHONE.md"
            target="_blank"
            rel="noreferrer"
          >
            Hướng dẫn cài đặt từng bước
          </a>
        </details>
      </section>
      <section className="mt-5">
        <h2>Kết nối dịch vụ</h2>
        <p>
          Chỉ lưu địa chỉ HTTPS dự kiến. Chưa gọi API. Không nhập khóa hoặc
          thông tin bí mật.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const connections = new FormData(e.currentTarget)
              .getAll("url")
              .map(String);
            if (!schema.safeParse({ ...data, connections }).success)
              return alert("Cần địa chỉ HTTPS hợp lệ");
            save({ connections });
          }}
        >
          {services.map((s, i) => (
            <label key={s + data.connections[i]}>
              {s} · Chưa kết nối
              <input type="url" name="url" defaultValue={data.connections[i]} />
            </label>
          ))}
          <button className="primary">Lưu cấu hình</button>
        </form>
      </section>
    </>
  );
}
