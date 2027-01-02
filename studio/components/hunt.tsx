import Link from "next/link";
import { Profit } from "./profit";
import { comparisonRows } from "@/lib/comparison";
import { Comparison } from "./comparison";
import { TikiCheck } from "./tiki-check";
import { ManualSource } from "./manual-source";
import { Radar, ArrowRight } from "lucide-react";
import type { Task } from "@/lib/db";
import { money } from "@/lib/rooms";
import { nominate } from "@/lib/hunt";
import { SearchForm } from "./search-form";
import { Photo } from "./product";
export function Hunt({ t, connected, scope, tools }: { scope:string; tools:boolean; t?: Task; connected: boolean }) {
  const last = t?.discovery;
  const rejection = t?.history.findLast(h => h.action === "reject");
  const rows = last && t ? comparisonRows(last, t.history, t.plans) : [];
  const ref = t ? (
    <>
      <input type="hidden" name="id" value={t.id} />
      <input type="hidden" name="version" value={t.version} />
    </>
  ) : null;
  const choose = (code: string) => (
    <form action={nominate}>
      {ref}
      <button className="primary" name="code" value={code}>
        Chọn để duyệt <ArrowRight />
      </button>
    </form>
  );
  return (
    <section className="panel stack">
      <div className="row">
        <i>
          <Radar />
        </i>
        <div>
          <h3>Săn sản phẩm</h3>
          <p>{t ? t.title : "Tạo nhiệm vụ khi tìm được sản phẩm"}</p>
        </div>
      </div>
      {rejection && (
        <div className="recommendation" id="replacement">
          <h3>Yêu cầu tìm sản phẩm thay thế</h3>
          {rejection.source?.name && <p>Đã từ chối · {rejection.source.name}</p>}
          <p className="whitespace-pre-wrap">{rejection.note}</p>
          <small>Chọn đề xuất khác, tìm lại hoặc lưu phiếu sản phẩm mới cho nhiệm vụ này.</small>
        </div>
      )}
      {tools && <SearchForm
        key={t?.id + ":" + t?.version}
        connected={connected}
        previous={
          last && {
            market: last.market,
            keyword: last.keyword,
            ceiling: last.ceiling,
          }
        }
      >
        <input type="hidden" name="scope" value={scope}/>
        {ref}
      </SearchForm>}{" "}
      {!t && <ManualSource scope={scope}/>}
      {last && (
        <div className="stack" id="results">
          <div>
            <h3>
              {last.items.length} đề xuất · {last.market}
            </h3>
            <small>
              {last.keyword || "Khám phá"} ·{" "}
              {last.ceiling
                ? "Tối đa " + money(Number(last.ceiling)) + " · "
                : ""}{" "}
              Lần tìm đã lưu ·{" "}
              {new Date(last.at).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              })}
            </small>
          </div>
          <p>
            {last.items.length
              ? "Ưu tiên tổng lượt bán, sau đó đến đánh giá và giá thấp. Các số liệu này chưa cho biết tốc độ tăng bán. Giá có thể thay đổi theo phân loại."
              : "Không có sản phẩm phù hợp. Thử đổi từ khóa hoặc tăng ngân sách."}
          </p>
          {t?.dossier.source && (
            <p>Chọn đề xuất sẽ thay thế sản phẩm nháp của nhiệm vụ này.</p>
          )}
          {t && last.items.length > 0 && (
            <Link className="outlineBtn" href={"?m=director&id=" + t.id + "#recommendation"}>
              Xem báo cáo tại Giám đốc AI →
            </Link>
          )}
          {last.items.length > 1 && t && (
            <Comparison key={last.at} rows={rows} minimum={last.market === "Shopee"} />
          )}
          <div className="huntGrid">
            {last.items.map((c, index) => (
              <article className="stack" key={c.code} id={"offer-" + c.code}>
                <Photo image={c.image} name={c.name} />
                <div>
                  <small>{c.supplier}</small>
                  <h3>{c.name}</h3>
                  <strong>
                    {last.market === "Shopee" ? "Từ " : ""}
                    {money(Number(c.price))}
                  </strong>
                  <p>
                    {c.sold === null
                      ? "Chưa rõ lượt bán"
                      : c.sold.toLocaleString("vi-VN") + " đã bán"}{" "}
                    · {c.rating ? c.rating + "/5" : "Chưa có đánh giá"}
                  </p>
                </div>
                <details className="opportunity">
                  <summary>
                    Điểm cơ hội · {rows[index].opportunity.score === null
                      ? "Chưa đủ dữ liệu" : rows[index].opportunity.score + "/100"}
                  </summary>
                  <ul>
                    {rows[index].opportunity.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                  <small>Điểm tham khảo theo quy tắc, không dự báo doanh số.
                    Thiếu dữ liệu tiêu chí nào thì không cộng điểm tiêu chí đó.</small>
                  <details>
                    <summary>Cách tính điểm</summary>
                    <small>
                      Hết hàng hoặc không có lãi được 0 điểm. Mỗi 1% lãi trên tổng giá trị đơn
                      được 2 điểm, tối đa 40. Từ 1, 10, 100, 1.000 lượt bán được lần lượt
                      5, 10, 15, 20 điểm. Mỗi sao được 4 điểm. Còn hàng được 10 điểm.
                      Giá khớp báo cáo được 5 điểm. Vẫn lãi khi giảm 20% số đơn, làm tròn
                      xuống, được 5 điểm. Chỉ dùng phương án đã lưu.
                    </small>
                  </details>
                </details>
                <a href={c.link} target="_blank" rel="noreferrer">
                  Đối chiếu trên {last.market} ↗
                </a>
                {t && (
                  <Profit key={t.id + last.at + c.code} price={c.price}
                    affiliate={last.market === "Shopee"} id={t.id}
                    version={t.version} code={c.code}
                    saved={t.plans[last.market + ":" + c.code]} />
                )}
                {rows[index].rejected ? (
                  <p>Đã từ chối trong nhiệm vụ này</p>
                ) : last.market === "Tiki" && t ? (
                  <TikiCheck id={t.id} version={t.version} code={c.code}
                    checks={t.history.filter((h) => h.action === "tiki" && h.code === c.code).reverse()}
                    key={t.id + ":" + t.version + ":" + c.code}>
                    {choose(c.code)}
                  </TikiCheck>
                ) : choose(c.code)}
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
