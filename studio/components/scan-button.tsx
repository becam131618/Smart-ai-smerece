"use client";

import { Radar } from "lucide-react";
export function ScanButton({ pending }: { pending: boolean }) {
  return (
    <button className="primary" disabled={pending}>
      <Radar className={pending ? "animate-spin" : ""} />
      {pending ? "Đang đối chiếu sản phẩm…" : "Tìm và xếp hạng"}
    </button>
  );
}
