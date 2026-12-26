import { redirect, notFound } from "next/navigation";
import { readSpace } from "@/lib/db";
import { office, owner, stages, actions } from "@/lib/catalog";
import Shell from "./shell";
import { Office } from "./office";
import { Admin } from "./admin";
const errors = new Map([
  [
    "offline",
    "Không đọc được nguồn. Kiểm tra mạng hoặc quyền API. Kết quả trước đó vẫn được giữ.",
  ],
  [
    "badQuery",
    "Kiểm tra lại từ khóa và giá tối đa. Không nhập URL hoặc thông tin cá nhân.",
  ],
  ["unpaired", "Văn phòng chưa ghép nối Shopee Affiliate."],
  ["invalidSource", "Nguồn chưa trả sản phẩm có mã, giá và ảnh hợp lệ."],
  ["limited", "Nguồn đang giới hạn yêu cầu. Hãy thử lại sau."],
  [
    "noMatches",
    "Không có sản phẩm phù hợp. Thử thay đổi từ khóa hoặc ngân sách.",
  ],
]);
export type Props = {
  searchParams: Promise<{ m?: string; id?: string; status?: string }>;
};
export async function Space({
  admin,
  searchParams,
}: Props & { admin: boolean }) {
  const data = await readSpace(admin);
  if (!data) redirect("/storefront?auth=login&error=access");
  const { m = "home", id, status } = await searchParams;
  const entry = (admin ? owner : office).find(([k]) => k === m);
  if (!entry) notFound();
  const alerts = admin
    ? data.events
        .slice(0, 5)
        .map(
          (e) =>
            e.name +
            " · " +
            e.event.replace(/create|pause|resume|approve/g, (a) => actions[a]),
        )
    : data.tasks
        .filter((t) => t.stage < 4)
        .map(
          (t) => (t.paused ? "Đã tạm dừng" : stages[t.stage]) + " · " + t.title,
        );
  return (
    <Shell
      admin={admin}
      current={m}
      alerts={alerts}
      name={admin ? "Quản trị chủ sở hữu" : data.offices[0].name}
    >
      <main className="stack">
        <div>
          <h1>{entry[1]}</h1>
          <p>{entry[2]}</p>
        </div>
        {status && (
          <div role="status" className="panel">
            {errors.get(status) ??
              (status === "saved"
                ? "Đã lưu thay đổi."
                : status === "invalid"
                  ? "Kiểm tra các trường, liên kết HTTPS và thứ tự ngày."
                  : status === "stale"
                    ? "Hồ sơ đã thay đổi hoặc đang tạm dừng. Hãy kiểm tra lại."
                    : status === "quota"
                      ? "Đã đạt hạn mức nhiệm vụ."
                      : "Không thể lưu. Kiểm tra quyền và tải lại dữ liệu.")}
          </div>
        )}
        {admin ? (
          <Admin m={m} data={data} />
        ) : (
          <Office m={m} data={data} id={id} />
        )}
      </main>
    </Shell>
  );
}
