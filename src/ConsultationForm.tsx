import { articleRef } from "./care";
import type { Draft } from "./model";
import { useState } from "react";
import { formBudget, type Budget, type Customer } from "./business";
import { interestOf, saveConsultation, type Session } from "./consulting";
import type { Data } from "./model";

export function BudgetInputs({ budget }: { budget?: Budget }) {
  return (
    <div className="budget-inputs">
      <label>
        Mức giá
        <select
          name="constraint"
          defaultValue={budget?.strict ? "under" : "max"}
        >
          <option value="max">Tối đa</option>
          <option value="under">Dưới</option>
        </select>
      </label>
      <label>
        Ngân sách (₫)
        <input
          name="budget"
          type="number"
          inputMode="numeric"
          min="1"
          max={Number.MAX_SAFE_INTEGER}
          defaultValue={budget?.limit}
          placeholder="Chưa rõ"
        />
      </label>
    </div>
  );
}

export function ConsultationForm({
  data,
  profile,
  article,
  session,
  close,
  apply,
}: {
  data: Data;
  profile?: Customer;
  article?: Draft;
  session: Session;
  close: () => void;
  apply: (customers: Customer[]) => void;
}) {
  const [id, pick] = useState(profile?.id ?? "");
  const [error, tell] = useState("");
  const existing = data.customers.find((c) => c.id === id);
  const interest = session.focus
    ? interestOf(session.focus)
    : (existing?.interest ?? "");
  return (
    <div className="overlay">
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Tóm tắt tư vấn"
        key={id}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const value = (name: string) => String(f.get(name) ?? "").trim();
          try {
            const customers = saveConsultation(data.customers, id, {
              name: value("name"),
              interest: value("interest"),
              need: value("need"),
              budget: formBudget(f),
              follow: value("follow"),
              note: value("note"),
              article: article && articleRef(article),
            });
            apply(customers);
          } catch {
            tell("Kiểm tra lại hồ sơ, biệt danh, ngân sách và ngày hẹn.");
          }
        }}
      >
        <h2>Tóm tắt tư vấn</h2>
        {article && (
          <small>
            Lưu nguồn bài · {article.format} · {article.code}
          </small>
        )}
        <small>
          Chỉ lưu khi khách đồng ý. Hồ sơ và bản sao lưu không được mã hóa. Lịch
          sử chỉ ghi tóm tắt, không lưu toàn bộ hội thoại.
        </small>
        {!profile && (
          <label>
            Hồ sơ nhận thông tin
            <select
              value={id}
              onChange={(e) => {
                pick(e.target.value);
                tell("");
              }}
            >
              <option value="">Tạo hồ sơ mới</option>
              {data.customers
                .filter((c) => c.phase !== "Ngừng chăm sóc")
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.contact || c.id.slice(-5)}
                  </option>
                ))}
            </select>
          </label>
        )}
        {existing ? (
          <p>
            <b>{existing.name}</b> · {existing.phase}
            <br />
            Kiểm tra các mục bên dưới trước khi cập nhật hồ sơ.
          </p>
        ) : (
          <label>
            Tên hoặc biệt danh
            <input name="name" required />
          </label>
        )}
        <label>
          Nhu cầu
          <input name="need" defaultValue={session.need || existing?.need} />
        </label>
        <BudgetInputs
          budget={session.budget ?? (!profile ? existing?.budget : undefined)}
        />
        <label>
          Sản phẩm quan tâm
          <select name="interest" defaultValue={interest}>
            <option value="">Chưa xác định</option>
            {interest &&
              !data.products.some((p) => interestOf(p) === interest) && (
                <option value={interest}>{interest}</option>
              )}
            {data.products.map((p) => (
              <option key={p.code} value={interestOf(p)}>
                {interestOf(p)}
                {p.origin === "Mẫu" || p.research?.sample ? " (Mẫu)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ngày hẹn tiếp theo
          <input type="date" name="follow" defaultValue={existing?.follow} />
        </label>
        <label>
          Ghi chú thêm
          <textarea
            name="note"
            rows={2}
            placeholder="Ví dụ: Cần kiểm tra màu trước khi tư vấn lại"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button type="button" onClick={close}>
            Hủy
          </button>
          <button className="primary">
            {existing ? "Cập nhật hồ sơ" : "Lưu hồ sơ mới"}
          </button>
        </div>
      </form>
    </div>
  );
}
