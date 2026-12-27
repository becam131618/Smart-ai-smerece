"use client";

import { FinanceAdvice } from "./finance-advice";
import Link from "next/link";
import { useMemo, useState } from "react";
import { financialReport, periodBounds, type Movement, type Period } from "@/lib/financial-report";

const money = (n: bigint) => n.toLocaleString("vi-VN") + " đ";

export function FinancialReport({ entries, titles, today }: {
  entries: Movement[]; titles: Record<string, string>; today: string;
}) {
  const [period, setPeriod] = useState<Period>("month");
  const [date, setDate] = useState(today);
  const [cash, setCash] = useState("");
  const { start, end } = periodBounds(date || today, period, today);
  const data = useMemo(() => financialReport(entries, start, end), [entries, start, end]);
  const opening = cash ? BigInt(cash) : null;
  return (
    <section className="panel stack" aria-label="Tài chính toàn văn phòng">
      <h3>Tài chính toàn văn phòng</h3>
      <small>Sổ thực tế nhập tay · Giờ Việt Nam · Đã loại bản ghi hủy</small>
      <div className="row flex-wrap">
        <label>Kỳ báo cáo
          <select value={period} onChange={e => {
            setPeriod(e.target.value as Period);
            setCash("");
          }}>
            <option value="day">Ngày</option>
            <option value="week">Tuần</option>
            <option value="month">Tháng</option>
          </select>
        </label>
        <label>Ngày trong kỳ
          <input type="date" value={date} min="0001-01-01" max={today} onChange={e => {
            if (e.target.validity.valid) {
              setDate(e.target.value);
              setCash("");
            }
          }} />
        </label>
      </div>
      <strong aria-live="polite">{start} – {end} · {data.count} bản ghi trong kỳ</strong>
      <div className="reportMetrics">
        <div>Đã thu<strong>{money(data.received)}</strong></div>
        <div>Đã chi<strong>{money(data.spent)}</strong></div>
        <div>Dòng tiền ròng<strong>{money(data.net)}</strong></div>
        <div>Doanh thu<strong>{money(data.revenue)}</strong></div>
        <div>Chi phí<strong>{money(data.costs)}</strong></div>
        <div>Lợi nhuận<strong>{money(data.profit)}</strong></div>
      </div>
      <small>Doanh thu và chi phí theo ngày phát sinh. Thanh toán công nợ chỉ thay đổi dòng tiền và số dư nợ. Tuần bắt đầu thứ Hai. Kỳ hiện tại tính đến hôm nay.</small>
      <div className="recommendation stack">
        <strong>Kiểm tra thiếu hụt dòng tiền</strong>
        <label>Số dư đầu kỳ để kiểm tra (đồng)
          <input inputMode="numeric" placeholder="Chưa nhập" value={cash} onChange={e => {
            if (/^\d{0,20}$/.test(e.target.value)) setCash(e.target.value);
          }} />
        </label>
        <small>Chỉ mô phỏng trên sổ đã nhập, không lưu số dư. Kiểm tra cuối mỗi ngày, không xét thứ tự thu chi trong ngày.</small>
        <strong>Vốn đầu kỳ tối thiểu · {money(data.required)}</strong>
        {opening !== null && <>
          <p>Số dư cuối kỳ · {money(opening + data.net)}</p>
          <strong role="status">{opening < data.required
            ? "Thiếu tối đa " + money(data.required - opening) + " vào " + data.lowestDay
            : "Đủ tiền ở cuối mỗi ngày trong kỳ."}</strong>
        </>}
        {data.daily.length > 0 && <details>
          <summary>Dòng tiền từng ngày có giao dịch</summary>
          {data.daily.map(row => <div className="entry" key={row.day}>
            <strong>{row.day}</strong>
            <p>Thu {money(row.received)} · Chi {money(row.spent)}</p>
            <small>{opening === null ? "Dòng tiền ròng lũy kế " + money(row.net)
              : "Số dư cuối ngày " + money(opening + row.net)}</small>
          </div>)}
        </details>}
      </div>
      <FinanceAdvice entries={entries} titles={titles} data={data} start={start} end={end} opening={opening} />
      <h4>Công nợ đến hết ngày {end}</h4>
      <div className="reportMetrics">
        <div>Còn phải thu<strong>{money(data.receivable)}</strong></div>
        <div>Phải thu quá hạn<strong>{money(data.overdueIn)}</strong></div>
        <div>Còn phải trả<strong>{money(data.payable)}</strong></div>
        <div>Phải trả quá hạn<strong>{money(data.overdueOut)}</strong></div>
      </div>
      {!!data.outstanding.length && <details>
        <summary>Khoản còn nợ, kể cả từ kỳ trước ({data.outstanding.length})</summary>
        {data.outstanding.map(({ entry, remaining }) => (
          <Link className="entry stack" key={entry.id} href={"?m=finance&id=" + entry.task + "#ledger"}>
            <strong>{entry.kind === "receivable" ? "Phải thu" : "Phải trả"} · {money(remaining)}</strong>
            <span>{titles[entry.task]} · {entry.due! < end ? "Quá hạn" : "Hạn"} {entry.due}</span>
          </Link>
        ))}
      </details>}
    </section>
  );
}
