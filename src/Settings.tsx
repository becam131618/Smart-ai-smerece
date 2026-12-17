import { services, schema, type Props } from "./model";
export function Settings({ data, save }: Props) {
  return (
    <>
      <section>
        <h2>Dữ liệu trên thiết bị</h2>
        <p>
          Sao lưu gồm kho, lịch sử lệnh, khách hàng, đơn hàng, bản nháp, lịch mô
          phỏng, nhiệm vụ, nhân viên và cấu hình. Không bao gồm cuộc tư vấn thử.
        </p>
        <button
          className="primary my-4"
          onClick={() => {
            const link = document.createElement("a");
            link.href = URL.createObjectURL(
              new Blob([JSON.stringify(data)], { type: "application/json" }),
            );
            link.download = "smart-ai.json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 5000);
          }}
        >
          Xuất sao lưu
        </button>
        <label>
          Nhập sao lưu JSON
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                const next = schema.parse(JSON.parse(await file.text()));
                if (confirm("Thay toàn bộ dữ liệu hiện tại bằng bản sao lưu?"))
                  save(next);
              } catch {
                alert("Tệp không hợp lệ. Giữ nguyên dữ liệu.");
              }
            }}
          />
        </label>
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
