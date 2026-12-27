import { diagnose } from "@/lib/budget-advice";
import { channelReports, metricKeys, metricLabels } from "@/lib/performance";
import type { Task } from "@/lib/db";

export function ChannelReport({ tasks }: { tasks: Task[] }) {
  const reports = channelReports(tasks.flatMap(task => task.library));
  if (!reports.length) return null;
  return (
    <section className="panel stack" aria-label="Hiệu quả theo kênh">
      <h3>Hiệu quả theo kênh</h3>
      <small>Lũy kế toàn văn phòng từ các bài đã đăng có số liệu nhập tay. Tiền tính bằng đồng.</small>
      {reports.map(report => {
        const { channel, count, reported, totals, profit, roi, roas } = report;
        return (
        <div key={channel} className="entry stack">
          <strong>{channel} · {reported}/{count} bài có số liệu</strong>
          {reported ? <div className="reportMetrics">
            {metricKeys.map(key => <div key={key}>{metricLabels[key]}
              <strong>{totals[key].toLocaleString("vi-VN")}</strong>
            </div>)}
            <div>Lợi nhuận<strong>{profit.toLocaleString("vi-VN")}</strong></div>
            <div>ROI<strong>{roi}</strong></div>
            <div>ROAS<strong>{roas}</strong></div>
          </div> : <small>Mở bài đã đăng trong Lịch đăng bài để nhập số liệu.</small>}
          {diagnose(report).notes.map(note => <p key={note}>{note}</p>)}
        </div>
        );
      })}
      <details>
        <summary>Cách tính hiệu quả</summary>
        <p>Lợi nhuận bằng tổng doanh thu trừ chi quảng cáo, giá vốn và chi phí khác.
          ROI là tỷ lệ phần trăm lợi nhuận trên tổng chi phí. ROAS bằng doanh thu từ quảng cáo chia cho chi quảng cáo.</p>
        <p>Tính trên tổng số liệu từng kênh. Dấu — xuất hiện khi mẫu số bằng 0.</p>
      </details>
    </section>
  );
}
