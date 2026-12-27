"use client";

import { Publications } from "./publications";
import { useState } from "react";
import { dailyContent, latestContent, type ContentVersion } from "@/lib/daily-content";
import { DailyContent, Library, type ContentContext } from "./daily-content";
import { campaignEnd, schedule } from "@/lib/schedule";

export function CampaignPresets() {
  const [message, setMessage] = useState("");
  return (
    <div>
      <p>Chọn thời lượng để điền ngày kết thúc, tính cả ngày bắt đầu. Lưu hồ sơ để xem lịch gợi ý.</p>
      <div className="row">
        {[7, 14, 30].map(days => (
          <button key={days} type="button" className="outlineBtn" onClick={event => {
            const fields = event.currentTarget.form?.elements;
            const start = fields?.namedItem("start");
            const end = fields?.namedItem("end");
            if (!(start instanceof HTMLInputElement && end instanceof HTMLInputElement)) return;
            const date = campaignEnd(start.value, days);
            if (date) end.value = date;
            setMessage(date ? "Đã điền ngày kết thúc " + date : "Hãy chọn ngày bắt đầu hợp lệ cho khoảng này.");
          }}>{days} ngày</button>
        ))}
      </div>
      <span role="status">{message}</span>
    </div>
  );
}

const money = (amount: number) => amount.toLocaleString("vi-VN") + " đ";

export function CampaignPlan({ campaign, ads, product, context, library }: { context: ContentContext; library: ContentVersion[]; product?: string; campaign: Record<string, string>; ads?: string }) {
  const [week, setWeek] = useState(0);
  const plan = schedule(campaign, ads, week);
  if (!plan) return null;
  return (
    <section id="production" className="panel stack">
      <h3>Lịch sản xuất gợi ý · {plan.days} ngày</h3>
      <strong>{campaign.name} · {campaign.channel}</strong>
      {campaign.goal && <p>Mục tiêu · {campaign.goal}</p>}
      <p>{plan.total === null ? "Chưa có ngân sách quảng cáo trong Chiến lược." :
        "Ngân sách quảng cáo từ Chiến lược " + money(plan.total) + ". Chia đều, phần dư cộng một đồng vào từng ngày đầu."}</p>
      <p>Dựa trên hồ sơ đã lưu. Không tự đăng bài, đặt lịch hoặc chi tiền.</p>
      <h4 aria-live="polite">Tuần {week + 1}/{plan.weeks} · {plan.theme}</h4>
      {plan.rows.map((row, index) => (
        <div className="entry" key={row.date}>
          <strong>{row.date}{row.budget !== null && " · " + money(row.budget)}</strong>
          <p>{row.action}</p>
          {product && row.date !== campaign.end && (
            <DailyContent context={context} saved={latestContent(library, campaign, row.date)} date={row.date} channel={campaign.channel}
              initial={dailyContent(product, campaign.channel, plan.theme, index)} />
          )}
        </div>
      ))}
      {plan.weeks > 1 && <div className="row">
        <button type="button" className="outlineBtn" disabled={!week} onClick={() => setWeek(week - 1)}>Tuần trước</button>
        <button type="button" className="outlineBtn" disabled={week + 1 >= plan.weeks} onClick={() => setWeek(week + 1)}>Tuần sau</button>
      </div>}
      <Publications library={library} context={context} editable={!!product} />
      <Library library={library} />
    </section>
  );
}
