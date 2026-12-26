"use client";
import { useFormStatus } from "react-dom";
import { Radar } from "lucide-react";
export function ScanButton() {
  const { pending } = useFormStatus();
  return (
    <button className="primary" disabled={pending}>
      <Radar className={pending ? "animate-spin" : ""} />
      {pending ? "Đang đối chiếu sản phẩm…" : "Tìm và xếp hạng"}
    </button>
  );
}
