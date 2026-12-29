import { transaction, type Task } from "@/lib/db";
import type { Movement } from "@/lib/financial-report";
import { vietnamDay } from "@/lib/sales-board";
import { FinancialReport } from "./financial-report";

export function readLedger(scope: string) {
  return transaction(
    async (db,user) => user?.office_id !== scope ? [] :
      (
        await db.query<Movement>(
          "select id,task_id as task,kind,amount::text,day::text,due::text,parent from studio.ledger where void_at is null",
        )
      ).rows,
  );
}
export async function OfficeFinance({ tasks, scope }: { tasks: Task[]; scope:string }) {
  const entries = await readLedger(scope);
  if (!entries.length) return null;
  const titles = Object.fromEntries(tasks.map((task) => [task.id, task.title]));
  return (
    <FinancialReport
      entries={entries}
      titles={titles}
      today={vietnamDay(new Date().getTime())}
    />
  );
}
