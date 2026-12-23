// Runs once an hour (on the hour in India) from the timer in worker.mjs (Cloudflare Cron Trigger).
// Each person gets: their daily reminder at the hour they chose (with bills due today or tomorrow), medicines at their
// hour, birthdays the day before, a payday note about bills that fall before the next salary, a gentle 4 PM nudge if
// nothing is logged (only if they turned nudges on), and a reminder about money friends owe on the 1st and 15th.
// Calendar: to-dos with a time come at the start of that hour, to-dos without one, SIPs, insurance and auto-debit EMIs come
// with the daily reminder, and IPO closing, allotment and listing days come at 10 AM.
// Nothing is sent in a person's quiet hours (About you in Profile), except medicines and to-dos you gave a time.
import { adminClient } from "./supa.mjs";
import { pushReady, sendAll, istNow } from "./push.mjs";

const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
const addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export const quiet = (me, hour) => {
  if (me?.quietFrom == null || me.quietFrom === "" || me.quietTo == null) return false;
  const a = +me.quietFrom, b = +me.quietTo;
  if (a === b) return false;
  return a < b ? hour >= a && hour < b : hour >= a || hour < b;
};
export function nextPayday(date, day) {
  const [y, m] = date.split("-").map(Number);
  for (let i = 0; i < 3; i++) {
    const yy = y + Math.floor((m - 1 + i) / 12), mm = ((m - 1 + i) % 12) + 1, last = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
    const d = `${yy}-${String(mm).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
    if (d >= date) return d;
  }
  return null;
}

// Does a to-do fall on this date? Repeats count from its first date, so the 31st lands on the last day of short months.
export function todoOn(t, date) {
  if (!t.due || t.done || t.remind === false || t.due > date) return false;
  if (t.due === date) return true;
  const base = t.first || t.due;
  if (t.every === "day") return true;
  if (t.every === "week") return Math.round((Date.parse(date) - Date.parse(base)) / 864e5) % 7 === 0;
  if (t.every !== "month" && t.every !== "year") return false;
  const [y, m, d] = date.split("-").map(Number), [, bm, bd] = base.split("-").map(Number), last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d === Math.min(bd, last) && (t.every === "month" || m === bm);
}

export async function runReminders() {
  if (!pushReady()) { console.log("Reminders are off: VAPID keys are not set."); return; }
  const sb = adminClient();
  const { date, hour } = istNow();
  const tomorrow = addDays(date, 1);
  const { data: subs, error } = await sb.from("push_subs").select("*");
  if (error) { console.error(error); return; }
  const byUser = new Map();
  for (const s of subs || []) byUser.set(s.user_id, [...(byUser.get(s.user_id) || []), s]);
  if (!byUser.size) return;
  const ids = [...byUser.keys()];
  const { data: profs } = await sb.from("profiles").select("id,goals").in("id", ids);
  const meOf = new Map((profs || []).map((p) => [p.id, p.goals?.me || {}]));
  // life_items may not exist yet (update-4 not run): then the extra reminders are skipped.
  const { data: items } = await sb.from("life_items").select("user_id,kind,date,data").in("user_id", ids).in("kind", ["med", "event", "split"]);
  const [{ data: todoRows }, { data: ipoRows }, { data: polRows }] = await Promise.all([
    sb.from("life_items").select("user_id,kind,date,data").in("user_id", ids).eq("kind", "todo").lte("date", date).eq("data->>done", "false").limit(1000),
    hour === 10 ? sb.from("life_items").select("user_id,kind,date,data").in("user_id", ids).eq("kind", "ipo").limit(1000) : { data: [] },
    sb.from("life_items").select("user_id,kind,date,data").in("user_id", ids).eq("kind", "policy").gte("date", date).lte("date", tomorrow),
  ]);
  const of = (rows, uid) => (rows || []).filter((i) => i.user_id === uid).map((i) => i.data || {});
  const itemsOf = (uid, kind) => (items || []).filter((i) => i.user_id === uid && i.kind === kind);

  for (const [uid, all] of byUser) {
    const me = meOf.get(uid) || {}, hush = quiet(me, hour), send = (list, msg) => sendAll(sb, list, msg).catch((e) => console.warn(e?.message));
    const daily = all.filter((s) => s.hour === hour);

    // Medicines: always sent, even in quiet hours.
    const meds = itemsOf(uid, "med").map((i) => i.data || {}).filter((m) => m.active !== false && m.push !== false && (!m.from || m.from <= date) && (!m.until || m.until >= date));
    const now = meds.flatMap((m) => (m.times || []).filter((t) => +String(t).slice(0, 2) === hour && !(m.taken?.[date] || []).includes(t)).map((t) => `${t} ${m.name}${m.dose ? " (" + m.dose + ")" : ""}`));
    if (now.length) await send(all, { title: "Medicine time 💊", body: now.join(", "), url: "/#today", tag: "med-" + hour });

    const todos = of(todoRows, uid).filter((t) => todoOn(t, date)), timed = todos.filter((t) => t.time && +t.time.slice(0, 2) === hour);
    if (timed.length) await send(all, { title: "To do", body: timed.map((t) => `${t.time} ${t.text}`).join(", "), url: "/#calendar", tag: "todo-" + hour });

    if (hush) continue;

    // IPOs in your tracker: closing day, allotment day and listing day.
    if (hour === 10) {
      const lines = of(ipoRows, uid).flatMap((i) => [
        i.status === "plan" && i.close === date ? `${i.name} closes today. Apply and approve the UPI request before 5 PM, or skip it.` : "",
        i.status === "plan" && i.open === date ? `${i.name} opens today.` : "",
        i.status === "applied" && i.close === date ? `${i.name} closes today. Check that you approved the UPI request.` : "",
        i.status === "applied" && i.allot === date ? `${i.name} allotment is due today.` : "",
        ["applied", "allotted"].includes(i.status) && i.listing === date ? `${i.name} lists today.` : "",
      ]).filter(Boolean);
      if (lines.length) await send(all, { title: "IPO dates", body: lines.join(" "), url: "/#calendar", tag: "ipo" });
    }

    if (daily.length) {
      const [{ data: bills }, { count: txN }, { count: mealN }, { data: loans }, { data: sips }] = await Promise.all([
        sb.from("recurring").select("name,amount,next_due,type").eq("user_id", uid).eq("active", true).eq("remind", true).gte("next_due", date).lte("next_due", tomorrow),
        sb.from("transactions").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("date", date),
        sb.from("meals").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("date", date),
        // Loans tab: card bills and EMIs that are not on auto-debit. Gives no rows if the loans table is not set up yet.
        sb.from("loans").select("name,kind,emi,outstanding,next_due,auto_emi").eq("user_id", uid).eq("status", "active").gt("outstanding", 0).gte("next_due", date).lte("next_due", tomorrow),
        sb.from("investments").select("name,sip_amount,sip_next").eq("user_id", uid).gt("sip_amount", 0).gte("sip_next", date).lte("sip_next", tomorrow),
      ]);
      const when = (d) => (d === date ? "today" : "tomorrow");
      const due = (bills || []).filter((b) => b.type === "exp").map((b) => `${b.name} ${inr(b.amount)} ${b.next_due === date ? "today" : "tomorrow"}`);
      for (const l of loans || []) {
        if (l.kind === "card_emi") continue; // part of the card bill
        if (l.kind !== "card" && l.auto_emi) { due.push(`${l.name} EMI ${inr(+l.emi)} ${when(l.next_due)} (auto-debit, keep it in your bank)`); continue; }
        due.push(`${l.name} ${inr(l.kind === "card" ? +l.outstanding : +l.emi)} ${l.next_due === date ? "today" : "tomorrow"}`);
      }
      for (const h of sips || []) due.push(`SIP ${h.name} ${inr(+h.sip_amount)} ${when(h.sip_next)}`);
      for (const p of (polRows || []).filter((r) => r.user_id === uid)) due.push(`${p.data?.name || "Insurance"} premium ${inr(+p.data?.premium || 0)} ${when(p.date)}`);
      const list = todos.filter((t) => !t.time).map((t) => t.text);
      const logged = (txN || 0) + (mealN || 0), hi = me.nick ? `${me.nick}, ` : "";
      const body = [
        logged ? `${hi}you've logged ${logged} thing${logged === 1 ? "" : "s"} today. Anything else to add?` : `${hi}you haven't logged anything today. Add your spends, meals and steps.`,
        list.length ? "To do today: " + list.join(", ") + "." : "",
        due.length ? "Due: " + due.join(", ") + "." : "",
      ].filter(Boolean).join(" ");
      await send(daily, { title: "Roz", body, url: due.length || list.length ? "/#calendar" : "/#today", tag: "daily" });
    }

    // Birthdays and anniversaries: the day before, at 10 AM.
    if (hour === 10) {
      const md = tomorrow.slice(5), ev = itemsOf(uid, "event").map((i) => i.data || {}).filter((e) => e.md === md);
      if (ev.length) await send(all, { title: "Tomorrow 🎁", body: ev.map((e) => `${e.name}'s ${e.type === "anniversary" ? "anniversary" : e.type === "birthday" ? "birthday" : e.type || "day"}${+e.gift ? ` (gift budget ${inr(e.gift)})` : ""}`).join(", "), url: "/#today", tag: "event" });
    }

    // Payday: 3 days before salary, list bills and EMIs that fall before it, at 9 AM.
    if (hour === 9 && +me.payday >= 1 && +me.payday <= 31) {
      const pay = nextPayday(date, +me.payday);
      if (pay && addDays(date, 3) === pay) {
        const [{ data: bills }, { data: loans }] = await Promise.all([
          sb.from("recurring").select("name,amount,type").eq("user_id", uid).eq("active", true).gte("next_due", date).lt("next_due", pay),
          sb.from("loans").select("name,kind,emi,outstanding").eq("user_id", uid).eq("status", "active").gt("outstanding", 0).gte("next_due", date).lt("next_due", pay),
        ]);
        const list = [...(bills || []).filter((b) => b.type === "exp").map((b) => [b.name, +b.amount]), ...(loans || []).filter((l) => l.kind !== "card_emi").map((l) => [l.name, l.kind === "card" ? +l.outstanding : +l.emi])];
        if (list.length) await send(all, { title: "Before payday", body: `Salary in 3 days. Still to pay before then: ${list.map(([n, a]) => `${n} ${inr(a)}`).join(", ")} (total ${inr(list.reduce((s, x) => s + x[1], 0))}). Keep this money aside.`, url: "/#money", tag: "payday" });
      }
    }

    // 4 PM: nothing logged and no steps yet, only if nudges are on.
    if (hour === 16 && me.nudges) {
      const [{ count: txN }, { count: mealN }, { data: st }] = await Promise.all([
        sb.from("transactions").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("date", date),
        sb.from("meals").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("date", date),
        sb.from("steps").select("steps").eq("user_id", uid).eq("date", date).maybeSingle(),
      ]);
      if (!(txN || 0) && !(mealN || 0) && !(+st?.steps)) await send(all, { title: "A small break?", body: "Drink a glass of water and take a 10-minute walk. Then log your day in Roz.", url: "/#today", tag: "nudge" });
    }

    // 1st and 15th at 11 AM: money friends still owe you.
    if (hour === 11 && ["01", "15"].includes(date.slice(8))) {
      const by = {};
      for (const s of itemsOf(uid, "split")) for (const l of s.data?.lines || []) if (!l.done && +l.amt > 0) { const k = String(l.n || "").trim(); if (k) by[k] = (by[k] || 0) + +l.amt; }
      const owed = Object.entries(by).sort((a, b) => b[1] - a[1]);
      if (owed.length) await send(all, { title: "Money to collect", body: owed.slice(0, 4).map(([n, a]) => `${n} owes you ${inr(a)}`).join(", ") + ".", url: "/#money", tag: "lend" });
    }
  }
}
