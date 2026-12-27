"use client";

import { useState } from "react";
import { office } from "@/lib/catalog";
import { approveDayPlan } from "@/lib/director-actions";
import type { dayPlan } from "@/lib/day-plan";

export function PlanForm({ id, version, day, title, items }: {
  id: string; version: number; day: string; title: string; items: ReturnType<typeof dayPlan>;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  return <form className="entry stack" action={approveDayPlan.bind(null, id, version, day)}>
    <strong>{title}</strong>
    {items.map(item => {
      const { room } = item;
      const name = office.find(([key]) => key === room)?.[1];
      const checked = picked.includes(room);
      return <div key={room} className="stack">
        <label className="row">
          <input type="checkbox" style={{width:"auto"}} name="pick" value={room}
            checked={checked} onChange={() => setPicked(checked ? picked.filter(r => r !== room) : [...picked,room])} />
          {name}
        </label>
        <small>{item.urgent && "Ưu tiên cao · "}{item.reason}</small>
        <div hidden={!checked}>
          <label>Yêu cầu cho {name}
            <textarea name={"note-" + room} defaultValue={item.instruction} rows={3}
              maxLength={500} required disabled={!checked} />
          </label>
          <label className="row">
            <input type="checkbox" style={{width:"auto"}} name={"urgent-" + room}
              disabled={!checked} defaultChecked={item.urgent} />Ưu tiên cao
          </label>
        </div>
        {!checked && <p>{item.instruction}</p>}
      </div>;
    })}
    <button className="primary" disabled={!picked.length}>Duyệt và giao cho {picked.length} phòng</button>
  </form>;
}
