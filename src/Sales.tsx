import { purchase } from "./model";
import { careSuggestion, resumeArticle } from "./care";
import { salesBrief } from "./teamWork";
import { useRef, useState } from "react";
import { Send, UserRoundPlus } from "lucide-react";
import { consultation } from "./distribution";
import { money } from "./services";
import type { Props, Product } from "./model";
import { budgetLabel } from "./business";
import { consult, resume } from "./consulting";
import { ConsultationForm } from "./ConsultationForm";
import { Link } from "./Products";
import { Photo } from "./Photo";

export function Sales({
  data,
  target,
  save,
  customerId,
  openProfile,
}: Props & { customerId?: string; openProfile: (id: string) => void }) {
  const composer = useRef<HTMLFormElement>(null);

  const [id, bind] = useState(customerId);
  const profile = data.customers.find((c) => c.id === id);
  const context = target
    ? consultation(data, target)
    : resumeArticle(data, profile);
  const brief = context && salesBrief(data, context.draft.id);
  const suggestion = profile && careSuggestion(profile, data.products);
  const [session, remember] = useState(() =>
    resume(data.products, profile, context?.product),
  );
  const [editing, edit] = useState(false);
  const [queries, add] = useState<
    { q: string; matches: Product[]; reply: string }[]
  >([]);
  if (id && (!profile || profile.phase === "Ngừng chăm sóc"))
    return (
      <section role="alert">Hồ sơ không còn hoặc đã ngừng chăm sóc.</section>
    );
  if (target && !context)
    return (
      <section role="alert">
        Bài đã thay đổi hoặc chưa duyệt. Kiểm tra lại bài gốc và thông tin trong
        kho trước khi tư vấn.
      </section>
    );
  function ask(q: string) {
    const { next, reply, matches } = consult(
      q,
      data.products,
      session,
      context?.product,
    );
    remember(next);
    add([...queries, { q, reply, matches }]);
    requestAnimationFrame(() =>
      document
        .getElementById("last-reply")
        ?.scrollIntoView({ block: "center" }),
    );
  }
  return (
    <section>
      <h2>Phòng kiểm thử tư vấn</h2>
      <p>
        Mô phỏng cục bộ · Không gửi tin nhắn ra ngoài. Giá mẫu chỉ để thử
        nghiệm.
      </p>
      {context && (
        <div className={target ? "article-context" : "team-result my-3"}>
          <small>
            {context.draft.format} ·{" "}
            {context.draft.sample ? "Mẫu thử nghiệm" : "Bài đã duyệt"}
          </small>
          <div className="with-photo my-2">
            <Photo p={context.product} compact />
            <div>
              <b>{context.product.name}</b>
              <small>
                {context.product.code} · {money(context.product)}
              </small>
            </div>
          </div>
          <details>
            <summary>Xem nội dung bài</summary>
            <p className="whitespace-pre-wrap my-2">{context.draft.body}</p>
          </details>
          {!profile && !queries.length && (
            <div className="mt-3">
              {brief ? (
                <>
                  <b>{brief.name} · Lời tư vấn đã duyệt</b>
                  <p className="whitespace-pre-wrap">{brief.text}</p>
                </>
              ) : (
                <>
                  <b>Gợi ý mở đầu</b>
                  <p>
                    Bạn đang xem {context.product.name} với giá tham khảo{" "}
                    {money(context.product)}. Bạn định dùng sản phẩm trong
                    trường hợp nào?
                  </p>
                </>
              )}
              {purchase(context.product).affiliate && (
                <small>
                  Mình có thể nhận hoa hồng nếu bạn mua qua liên kết này.
                </small>
              )}
              <Link p={context.product} />
            </div>
          )}
        </div>
      )}
      {profile && (
        <div className="article-context">
          <b>Đang tư vấn · {profile.name}</b>
          {!queries.length && suggestion && (
            <div className="team-result my-2">
              <b>Gợi ý chăm sóc · Mô phỏng</b>
              <p>{suggestion.text}</p>
              {suggestion.product && purchase(suggestion.product).affiliate && (
                <small>
                  Mình có thể nhận hoa hồng nếu bạn mua qua liên kết này.
                </small>
              )}
              {suggestion.product && <Link p={suggestion.product} />}
            </div>
          )}
          {profile.interest && !session.focus && (
            <small>
              Quan tâm trước đây · {profile.interest}. Kiểm tra lại mã trong
              kho.
            </small>
          )}
          {profile.notes[0] && (
            <details>
              <summary>Ghi chú gần nhất</summary>
              {profile.notes[0].body}
            </details>
          )}
          <button className="accent" onClick={() => openProfile(profile.id)}>
            Mở hồ sơ khách
          </button>
        </div>
      )}
      {(session.focus || session.need || session.budget) && (
        <div className="session-summary">
          <b>Đang ghi nhớ</b>
          {session.need && <p>{session.need}</p>}
          {session.focus && (
            <div className="with-photo">
              {context?.product.code !== session.focus.code && (
                <Photo p={session.focus} compact />
              )}
              <div>
                <b>{session.focus.name}</b>
                <small>
                  {session.focus.code} · {money(session.focus)}
                  {session.focus.origin === "Mẫu" ||
                  session.focus.research?.sample
                    ? " · Mẫu"
                    : ""}
                </small>
              </div>
            </div>
          )}
          {session.budget && (
            <div className="row">
              <b>{budgetLabel(session.budget)}</b>
              <button
                className="accent"
                onClick={() => remember({ ...session, budget: undefined })}
              >
                Bỏ ngân sách
              </button>
            </div>
          )}
        </div>
      )}
      {!profile && !context && !queries.length && (
        <p className="my-3">
          Thử “Tôi cần tai nghe dưới 500k để học online”, rồi hỏi “Có mẫu nào rẻ
          hơn?”
        </p>
      )}
      {queries.map(({ q, matches, reply }, i) => {
        return (
          <div
            className="my-5"
            key={i}
            id={i === queries.length - 1 ? "last-reply" : undefined}
          >
            <b>Khách · {q}</b>
            <p>{reply}</p>
            {matches.map((p) => (
              <div key={p.code} className="my-3">
                <div className="with-photo">
                  <Photo p={p} />
                  <div>
                    <b>
                      {p.name} · {p.code}
                    </b>
                    <p>
                      {money(p)}
                      {p.origin === "Mẫu" || p.research?.sample ? " · Mẫu" : ""}
                    </p>
                  </div>
                </div>
                {purchase(p).affiliate && (
                  <small>
                    Mình có thể nhận hoa hồng nếu bạn mua qua liên kết này.
                  </small>
                )}
                <Link p={p} />
                {matches.length > 1 && (
                  <button
                    className="accent"
                    onClick={() => remember({ ...session, focus: p })}
                  >
                    {session.focus?.code === p.code
                      ? "Đã chọn " + p.code
                      : "Chọn " + p.code + " để tư vấn"}
                  </button>
                )}
                {!purchase(p).link && (
                  <details>
                    <summary>Xem sản phẩm (mô phỏng)</summary>
                    {p.category} · {p.name} · {money(p)}
                  </details>
                )}
              </div>
            ))}
          </div>
        );
      })}
      {context && (
        <div className="flex gap-2 flex-wrap my-3 quick-questions">
          {[
            "Mẫu trong bài giá bao nhiêu?",
            "Có mẫu nào rẻ hơn?",
            "So sánh với mẫu trong bài",
          ].map((q) => (
            <button className="accent" key={q} onClick={() => ask(q)}>
              {q}
            </button>
          ))}
        </div>
      )}
      <form
        ref={composer}
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const q = String(new FormData(e.currentTarget).get("q")).trim();
          if (q) ask(q);
          e.currentTarget.reset();
        }}
      >
        <input name="q" placeholder="Ví dụ: Tôi cần tai nghe" required />
        <button title="Gửi thử" className="primary">
          <Send />
        </button>
      </form>
      {(!!queries.length || context || profile) && (
        <div className="care-tools">
          <button className="primary w-full" onClick={() => edit(true)}>
            <UserRoundPlus /> Lưu tóm tắt & hẹn chăm sóc
          </button>
          <small>
            Hội thoại chỉ dùng trong phiên này. Kiểm tra tóm tắt trước khi lưu
            vào hồ sơ.
          </small>
          <button
            className="accent w-full"
            onClick={() => {
              composer.current?.reset();
              add([]);
              bind(undefined);
              remember(
                resume(
                  data.products,
                  undefined,
                  target ? context?.product : undefined,
                ),
              );
              window.scrollTo(0, 0);
            }}
          >
            Cuộc trò chuyện mới
          </button>
        </div>
      )}
      {editing && (
        <ConsultationForm
          data={data}
          article={context?.draft}
          session={session}
          profile={profile}
          close={() => edit(false)}
          apply={(customers) => {
            save({ customers });
            bind(customers[0].id);
            remember(resume(data.products, customers[0]));
            edit(false);
            window.scrollTo(0, 0);
          }}
        />
      )}
    </section>
  );
}
