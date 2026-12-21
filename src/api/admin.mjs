// Superadmin actions: list, create, reset password, disable, change role, delete users.
// Runs on the server with the service role key; the caller must be signed in as a superadmin.
import { adminClient, bearer, caller, json, userClient } from "../lib/supa.mjs";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  let sb;
  try { sb = adminClient(); } catch (e) { return json({ error: e.message }, 500); }

  const me = await caller(req, sb);
  if (!me) return json({ error: "Please sign in again." }, 401);
  // Read the caller's role as the caller (their own row is always readable to them).
  const { data: prof, error: profErr } = await userClient(bearer(req)).from("profiles").select("role").eq("id", me.id).maybeSingle();
  if (profErr) return json({ error: "Could not check your role: " + profErr.message }, 500);
  if (prof?.role !== "superadmin") return json({ error: "Your login is not marked as superadmin in the database." }, 403);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request." }, 400); }
  const id = typeof body.id === "string" ? body.id : "";
  const notSelf = () => (id && id !== me.id ? null : json({ error: "You can't do that to your own account." }, 400));

  try {
    switch (body.action) {
      case "list": {
        const users = [];
        for (let page = 1; page <= 50; page++) {
          const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
          if (error) throw error;
          users.push(...data.users);
          if (data.users.length < 1000) break;
        }
        const { data: profiles, error } = await sb.from("profiles").select("id, full_name, role");
        if (error) throw error;
        const byId = Object.fromEntries(profiles.map((p) => [p.id, p]));
        return json({
          users: users.map((u) => ({
            id: u.id,
            email: u.email,
            name: byId[u.id]?.full_name || u.user_metadata?.full_name || "",
            role: byId[u.id]?.role || "user",
            created: u.created_at,
            lastSignIn: u.last_sign_in_at,
            disabled: Boolean(u.banned_until && new Date(u.banned_until) > new Date()),
            me: u.id === me.id,
          })),
        });
      }
      case "create": {
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const name = String(body.name || "").trim().slice(0, 60);
        const role = body.role === "superadmin" ? "superadmin" : "user";
        if (!EMAIL.test(email)) return json({ error: "Enter a valid email address." }, 400);
        if (password.length < 8) return json({ error: "Password must be at least 8 characters." }, 400);
        const { data, error } = await sb.auth.admin.createUser({
          email, password, email_confirm: true, user_metadata: { full_name: name },
        });
        if (error) return json({ error: error.message }, 400);
        const { error: pErr } = await sb.from("profiles").upsert({ id: data.user.id, email, full_name: name, role });
        if (pErr) throw pErr;
        return json({ ok: true, id: data.user.id });
      }
      case "password": {
        const password = String(body.password || "");
        if (!id) return json({ error: "Pick a user." }, 400);
        if (password.length < 8) return json({ error: "Password must be at least 8 characters." }, 400);
        const { error } = await sb.auth.admin.updateUserById(id, { password });
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }
      case "disable": {
        const bad = notSelf(); if (bad) return bad;
        const { error } = await sb.auth.admin.updateUserById(id, { ban_duration: body.disabled ? "876000h" : "none" });
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }
      case "role": {
        const bad = notSelf(); if (bad) return bad;
        const role = body.role === "superadmin" ? "superadmin" : "user";
        const { error } = await sb.from("profiles").update({ role }).eq("id", id);
        if (error) throw error;
        return json({ ok: true });
      }
      case "delete": {
        const bad = notSelf(); if (bad) return bad;
        const { error } = await sb.auth.admin.deleteUser(id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }
      case "errors": {
        const { data, error } = await sb.from("error_log").select("*").order("created_at", { ascending: false }).limit(60);
        if (error) return json({ errors: [], setup: true });
        const { data: profiles } = await sb.from("profiles").select("id, full_name, email");
        const who = Object.fromEntries((profiles || []).map((p) => [p.id, p.full_name || p.email || ""]));
        return json({ errors: data.map((e) => ({ ...e, who: who[e.user_id] || "" })) });
      }
      case "clear_errors": {
        const { error } = await sb.from("error_log").delete().gte("created_at", "2000-01-01");
        if (error) throw error;
        return json({ ok: true });
      }
      case "mfa_reset": {
        if (!id) return json({ error: "Pick a user." }, 400);
        const { data, error } = await sb.auth.admin.mfa.listFactors({ userId: id });
        if (error) return json({ error: error.message }, 400);
        for (const f of data?.factors || []) {
          const { error: e2 } = await sb.auth.admin.mfa.deleteFactor({ userId: id, id: f.id });
          if (e2) return json({ error: e2.message }, 400);
        }
        return json({ ok: true, removed: (data?.factors || []).length });
      }
      default:
        return json({ error: "Unknown action." }, 400);
    }
  } catch (e) {
    console.error(e);
    return json({ error: e?.message || "Something went wrong." }, 500);
  }
};

export const config = { path: "/api/admin" };
