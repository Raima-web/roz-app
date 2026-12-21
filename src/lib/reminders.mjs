// Runs every hour from the timer in worker.mjs (Cloudflare Cron Trigger). Sends each person their daily reminder
// at the hour they chose, plus a note about bills due today or tomorrow.
import { adminClient } from "./supa.mjs";
import { pushReady, sendAll, istNow } from "./push.mjs";

const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

export async function runReminders() {
  if (!pushReady()) { console.log("Reminders are off: VAPID keys are not set."); return; }
  const sb = adminClient();
  const { date, hour } = istNow();
  const tomorrow = new Date(Date.parse(date + "T00:00:00Z") + 864e5).toISOString().slice(0, 10);
  const { data: subs, error } = await sb.from("push_subs").select("*").eq("hour", hour);
  if (error) { console.error(error); return; }
  const byUser = new Map();
  for (const s of subs || []) byUser.set(s.user_id, [...(byUser.get(s.user_id) || []), s]);
  for (const [uid, list] of byUser) {
    const [{ data: bills }, { count: txN }, { count: mealN }, { data: loans }] = await Promise.all([
      sb.from("recurring").select("name,amount,next_due,type").eq("user_id", uid).eq("active", true).eq("remind", true).gte("next_due", date).lte("next_due", tomorrow),
      sb.from("transactions").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("date", date),
      sb.from("meals").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("date", date),
      // Loans tab: card bills and EMIs that are not on auto-debit. Gives no rows if the loans table is not set up yet.
      sb.from("loans").select("name,kind,emi,outstanding,next_due,auto_emi").eq("user_id", uid).eq("status", "active").gt("outstanding", 0).gte("next_due", date).lte("next_due", tomorrow),
    ]);
    const due = (bills || []).filter((b) => b.type === "exp").map((b) => `${b.name} ${inr(b.amount)} ${b.next_due === date ? "today" : "tomorrow"}`);
    for (const l of loans || []) {
      if (l.kind !== "card" && l.auto_emi) continue;
      due.push(`${l.name} ${inr(l.kind === "card" ? +l.outstanding : +l.emi)} ${l.next_due === date ? "today" : "tomorrow"}`);
    }
    const logged = (txN || 0) + (mealN || 0);
    const body = [
      logged ? `You've logged ${logged} thing${logged === 1 ? "" : "s"} today. Anything else to add?` : "You haven't logged anything today. Add your spends, meals and steps.",
      due.length ? "Due: " + due.join(", ") + "." : "",
    ].filter(Boolean).join(" ");
    await sendAll(sb, list, { title: "Roz", body, url: (loans || []).length ? "/#loans" : due.length ? "/#money" : "/#today", tag: "daily" });
  }
}


