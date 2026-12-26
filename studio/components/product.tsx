"use client";
import { useState } from "react";
import { ImageOff, ExternalLink } from "lucide-react";
import { money, safeLink } from "@/lib/rooms";
import type { Task } from "@/lib/db";
export function Product({ t }: { t: Task }) {
  const { source: s, analysis: a } = t.dossier;
  if (!s) return null;
  const link = safeLink(s.link),
    image = safeLink(s.image);
  return (
    <div className="product">
      <Photo image={image} name={s.name} />{" "}
      <div>
        <small>{s.supplier}</small>
        <h3>{s.name}</h3>
        <strong>{money(Number(s.price))}</strong>
        {link && (
          <a href={link} target="_blank" rel="noreferrer">
            {new URL(link).hostname}
            <ExternalLink size={15} />
          </a>
        )}
      </div>
      <div className="row flex-wrap col-span-full">
        <span className="tag">
          {t.stage === 0
            ? "Bản nháp"
            : t.stage === 1
              ? "Chờ duyệt"
              : "Đã duyệt"}
        </span>
        <small>
          {a
            ? "Tự chấm · " +
              (Number(a.demand) + Number(a.quality) + Number(a.fit)) +
              "/15"
            : "Chưa có điểm"}
        </small>
      </div>
    </div>
  );
}
export function Photo({ image, name }: { image?: string; name: string }) {
  const [failed, setFailed] = useState("");
  return (
    <>
      {" "}
      {image && failed !== image ? (
        // eslint-disable-next-line @next/next/no-img-element -- Ảnh gốc do người dùng chỉ định, không tải qua máy chủ.
        <img
          referrerPolicy="no-referrer"
          src={image}
          loading="lazy"
          alt={name}
          onError={() => setFailed(image)}
        />
      ) : (
        <div className="missing">
          <ImageOff />
          Ảnh lỗi
        </div>
      )}
    </>
  );
}
