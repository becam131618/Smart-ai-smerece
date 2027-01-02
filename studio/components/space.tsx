import { notices } from "@/lib/planner";
import { redirect, notFound } from "next/navigation";
import { readSpace } from "@/lib/db";
import Link from "next/link";
import {
  officeMenu,
  officeParent,
  office,
  owner,
  stages,
  actions,
} from "@/lib/catalog";
import Shell from "./shell";
import { Office } from "./office";
import { Admin } from "./admin";
export type Props = {
  searchParams: Promise<{ collection?:string;lookup?:string;originFilter?:string;history?:string; runState?:string; since?:string; page?:string; step?:string; m?: string; id?: string; status?: string }>;
};
export async function Space({
  admin,
  searchParams,
}: Props & { admin: boolean }) {
  const data = await readSpace(admin,await searchParams);
  if (!data) redirect("/storefront?auth=login&error=access");
  const { m = "home", id, status } = await searchParams;
  const entry = (admin ? owner : office).find(([k]) => k === m);
  if (!entry) notFound();
  const parent = officeParent(m);
  const tabs =
    !admin && (parent === "strategy" || parent === "sales")
      ? office.filter(([key]) => officeParent(key) === parent)
      : [];
  const title = admin
    ? entry[1]
    : officeMenu.find(([key]) => key === parent)?.[1];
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
      choices={data.choices}
      scope={data.user.office_id}
      account={data.user.email}
      current={m}
      alerts={alerts}
      name={admin ? "Quản trị chủ sở hữu" : data.offices[0].name}
    >
      <main className="stack">
        <div>
          <h1>{!admin && m === "home" ? "Tổng quan văn phòng" : title}</h1>
          {(admin || m !== "home") && <p>{entry[2]}</p>}
        </div>
        {!!tabs.length && (
          <nav className="shortcuts" aria-label="Chuyên mục">
            {tabs.map(([key, label]) => (
              <Link
                key={key}
                aria-current={key === m ? "page" : undefined}
                href={
                  "?m=" +
                  key +
                  (typeof id === "string"
                    ? "&id=" + encodeURIComponent(id)
                    : "")
                }
              >
                {label}
              </Link>
            ))}
          </nav>
        )}
        {status && (
          <div
            role="status"
            className={status === "saved" ? "panel saved" : "panel failed"}
          >
            {status === "saved"
              ? "Đã lưu thay đổi."
              : typeof status==="string" && status.startsWith("ai-") && Object.hasOwn(notices,status.slice(3)) ? notices[status.slice(3) as keyof typeof notices]
              : status === "work-quota" ? "Đã hết hạn mức thực thi hoặc lưu trữ."
              : status === "work-failed" ? "Công cụ dừng. Xem lỗi trong lịch sử thực thi."
              : status === "work-missing" ? "Thiếu kết quả công cụ đã duyệt."
              : status === "clarify" ? "Hãy chọn phòng phụ trách và mô tả mục tiêu rõ hơn."
              : status === "duplicate" ? "Mục tiêu này đã có kế hoạch đang mở."
              : status === "conflict" ? "Cấu hình đã thay đổi. Tải lại và kiểm tra trước khi lưu." : status === "invalid"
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
          <Office filter={await searchParams} m={m} data={data} id={id} />
        )}
      </main>
    </Shell>
  );
}
