import { redirect, notFound } from "next/navigation";
import { readSpace } from "@/lib/db";
import { office, owner, stages, actions } from "@/lib/catalog";
import Shell from "./shell";
import { Office } from "./office";
import { Admin } from "./admin";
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
            {status === "saved"
              ? "Đã lưu thay đổi."
              : status === "invalid"
                ? "Kiểm tra các trường, liên kết HTTPS và thứ tự ngày."
                : status === "reason"
                  ? "Nhập lý do từ chối từ 1 đến 500 ký tự."
                : status === "replacement"
                  ? "Hãy chọn hoặc lưu sản phẩm khác tại Nguồn trước khi trình lại."
                : status === "soldOut"
                  ? "Tiki báo hết hàng. Kiểm tra lại ở Nguồn hoặc chọn sản phẩm khác."
                : status === "stale"
                  ? "Hồ sơ đã thay đổi hoặc đang tạm dừng. Hãy kiểm tra lại."
                  : status === "quota"
                    ? "Đã đạt hạn mức nhiệm vụ."
                    : "Không thể lưu. Kiểm tra quyền và tải lại dữ liệu."}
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
