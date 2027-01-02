"use client";
import { PrimaryButton } from "@/components/ui/primary-button";
import { useFormStatus } from "react-dom";
import { ArrowRight } from "lucide-react";
import { task } from "@/lib/actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <PrimaryButton disabled={pending} aria-busy={pending}>
      {pending ? "Đang giao nhiệm vụ…" : "Giao nhiệm vụ"} <ArrowRight />
    </PrimaryButton>
  );
}

export function Goal({scope}:{scope:string}) {
  return (
    <form className="stack goal" action={task}>
      <input type="hidden" name="scope" value={scope}/>
      <input type="hidden" name="op" value="create" />
      <label>
        Mục tiêu công việc
        <textarea
          name="note"
          required
          maxLength={500}
          onChange={(e) =>
            e.target.setCustomValidity(
              e.target.value.trim() ? "" : "Hãy nhập mục tiêu công việc.",
            )
          }
          onInvalid={(e) =>
            e.currentTarget.setCustomValidity("Hãy nhập mục tiêu công việc.")
          }
          placeholder="Bạn muốn văn phòng làm gì hôm nay?"
        />
      </label>
      <Submit />
      <a href="?m=director#objectives">Lập kế hoạch kinh doanh hoặc website</a>
    </form>
  );
}
