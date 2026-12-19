import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { auditLink } from "./linkAudit";
import { current } from "./content";
import { scopedOrders } from "./productFlow";
import type { Data, Product } from "./model";
import { Photo } from "./Photo";

const labels = {
  blocked: "Tạm ngưng",
  manual: "Cần đối chiếu",
  matched: "Khớp mã",
  missing: "Chưa gắn",
};
type Status = keyof typeof labels;

export function LinkEvidence({ p }: { p: Product }) {
  const check = auditLink(p);
  return (
    <div className="my-2 rounded-xl bg-slate-400/10 p-3 [overflow-wrap:anywhere]">
      <b
        className={
          check.status === "blocked"
            ? "text-red-600 dark:text-red-400"
            : "accent"
        }
      >
        {labels[check.status]}
      </b>
      <p>{check.message}</p>
      <small>
        Mã nguồn · {check.expected || "Chưa rõ"}
        <br />
        Mã trên link · {check.actual || "Chưa rõ"}
      </small>
      {p.shopeeInfo?.ends && (
        <small>
          Hạn ưu đãi · {new Date(p.shopeeInfo.ends).toLocaleString("vi-VN")}
        </small>
      )}
      <div className="flex gap-3 flex-wrap">
        {p.url && (
          <a className="min-h-11" href={p.url} target="_blank" rel="noreferrer">
            Xem nguồn ↗
          </a>
        )}
        {p.affiliate && check.status !== "blocked" && (
          <a
            className="min-h-11"
            href={p.affiliate.url}
            target="_blank"
            rel="noreferrer"
          >
            Đối chiếu link ↗
          </a>
        )}
      </div>
    </div>
  );
}

export function LinkCheck({
  target,
  data,
  choose,
  report,
  editDraft,
}: {
  target?: string;
  data: Data;
  choose: (p: Product) => void;
  report: (code: string) => void;
  editDraft: (id: string) => void;
}) {
  const rows = data.products
    .filter((p) => p.affiliate)
    .map((p) => ({ p, status: auditLink(p).status }));
  const [filter, set] = useState<Status | undefined>(
    target === "links:blocked"
      ? "blocked"
      : target === "links:manual"
        ? "manual"
        : undefined,
  );
  const [id, open] = useState("");
  const visible = rows.filter((r) => r.status === filter);
  const p = visible.find((r) => r.p.code === id)?.p;
  const drafts = p ? data.drafts.filter((d) => d.code === p.code) : [];
  const stale = drafts.filter((d) => !current(d, p));
  if (!rows.length) return null;
  return (
    <section id="link-check">
      <h2 className="flex items-center gap-2">
        <ShieldCheck />
        Kiểm tra liên kết đã lưu
      </h2>
      <small>
        So sánh mã tại thiết bị. Cần xác nhận đích đến và quyền nhận hoa hồng
        với sàn.
      </small>
      <div className="team-stats">
        {(["blocked", "manual", "matched"] as const).map((status) => {
          const count = rows.filter((r) => r.status === status).length;
          return (
            <button
              key={status}
              disabled={!count}
              className="rounded-xl flex-col gap-1 px-0 bg-slate-400/10 aria-pressed:bg-teal-500/20"
              aria-pressed={filter === status}
              onClick={() => {
                set(status === filter ? undefined : status);
                open("");
              }}
            >
              <b>{count}</b>
              <small>{labels[status]}</small>
            </button>
          );
        })}
      </div>
      {visible.map(({ p: item }) => (
        <div key={item.code}>
          <button
            className="item w-full text-left"
            aria-expanded={p === item}
            onClick={() => open(p === item ? "" : item.code)}
          >
            <Photo compact p={item} />
            <span className="grow min-w-0">
              {item.name}
              <small>
                {item.code} · {item.affiliate?.network}
              </small>
            </span>
            {p === item ? "−" : "+"}
          </button>
          {p === item && (
            <div className="pb-3">
              <LinkEvidence p={p} />
              <small>
                {drafts.length} bản nội dung · {stale.length} cần làm mới ·{" "}
                {scopedOrders(data, p.code).length} đơn khớp sản phẩm. Đơn khớp
                mã chưa xác nhận phát sinh từ liên kết này.
              </small>
              <div className="flex gap-1 flex-wrap">
                <button className="accent min-h-11" onClick={() => choose(p)}>
                  Sửa liên kết
                </button>
                {drafts.length > 0 && (
                  <button
                    className="accent min-h-11"
                    onClick={() => editDraft((stale[0] ?? drafts[0]).id)}
                  >
                    {stale.length ? "Xem bài cần làm mới" : "Xem nội dung"}
                  </button>
                )}
                <button
                  className="accent min-h-11"
                  onClick={() => report(p.code)}
                >
                  Báo cáo sản phẩm
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
