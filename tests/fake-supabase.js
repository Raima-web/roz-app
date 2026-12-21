// A pretend Supabase for tests: keeps every table in this browser's localStorage, so the app runs with no server.
// tests/smoke.mjs loads it in place of the real supabase-js library.
(function () {
  const UID = '00000000-0000-4000-8000-000000000001';
  const KEYS = { steps: ['user_id', 'date'], month_plans: ['user_id', 'month'], invest_days: ['user_id', 'date'], household_members: ['household_id', 'user_id'], household_totals: ['household_id', 'user_id', 'month'], push_subs: ['endpoint'] };
  const pk = (t) => KEYS[t] || ['id'];
  const db = () => { try { return JSON.parse(localStorage.getItem('fake-db') || '{}'); } catch { return {}; } };
  const save = (d) => localStorage.setItem('fake-db', JSON.stringify(d));
  const seed = () => { const d = db(); if (!d.profiles) { d.profiles = [{ id: UID, email: 'test@example.com', full_name: 'Test', role: 'superadmin', goals: {} }]; save(d); } };
  seed();
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
  class Q {
    constructor(t) { this.t = t; this.op = 'select'; this.f = []; this.ord = null; this.rng = null; this.one = null; this.lim = null; this.cnt = null; }
    select(_c, o) { if (this.op === 'select') this.op = 'select'; else this.ret = true; if (o && o.count) { this.cnt = true; this.head = o.head; } return this; }
    insert(v) { this.op = 'insert'; this.v = v; return this; }
    upsert(v) { this.op = 'upsert'; this.v = v; return this; }
    update(v) { this.op = 'update'; this.v = v; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(c, v) { this.f.push((r) => String(r[c]) === String(v)); return this; }
    neq(c, v) { this.f.push((r) => String(r[c]) !== String(v)); return this; }
    gte(c, v) { this.f.push((r) => r[c] >= v); return this; }
    lte(c, v) { this.f.push((r) => r[c] <= v); return this; }
    gt(c, v) { this.f.push((r) => r[c] > v); return this; }
    lt(c, v) { this.f.push((r) => r[c] < v); return this; }
    in(c, vs) { this.f.push((r) => vs.map(String).includes(String(r[c]))); return this; }
    is(c, v) { this.f.push((r) => (r[c] ?? null) === v); return this; }
    match(o) { for (const [k, v] of Object.entries(o)) this.eq(k, v); return this; }
    order(c, o) { this.ord = [c, !(o && o.ascending === false)]; return this; }
    range(a, b) { this.rng = [a, b]; return this; }
    limit(n) { this.lim = n; return this; }
    single() { this.one = 'single'; return this; }
    maybeSingle() { this.one = 'maybe'; return this; }
    then(res, rej) { return Promise.resolve().then(() => this.run()).then(res, rej); }
    run() {
      const d = db(), rows = d[this.t] || (d[this.t] = []), mine = (r) => this.f.every((f) => f(r));
      const now = new Date().toISOString();
      let out = [];
      if (this.op === 'insert' || this.op === 'upsert') {
        for (const v0 of [].concat(this.v)) {
          const v = { ...v0 }; if (!('user_id' in v) && this.t !== 'profiles' && this.t !== 'households') v.user_id = UID;
          if (pk(this.t)[0] === 'id' && v.id == null) v.id = uuid(); if (!v.created_at) v.created_at = now;
          const i = rows.findIndex((r) => pk(this.t).every((k) => String(r[k]) === String(v[k])));
          if (i >= 0) { if (this.op === 'insert') return { data: null, error: { message: 'duplicate key', code: '23505' } }; rows[i] = { ...rows[i], ...v }; out.push(rows[i]); }
          else { rows.push(v); out.push(v); }
        }
      } else if (this.op === 'update') { rows.forEach((r, i) => { if (mine(r)) { rows[i] = { ...r, ...this.v }; out.push(rows[i]); } }); }
      else if (this.op === 'delete') { d[this.t] = rows.filter((r) => { if (mine(r)) { out.push(r); return false; } return true; }); }
      else {
        out = rows.filter(mine);
        if (this.ord) { const [c, asc] = this.ord; out.sort((a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * (asc ? 1 : -1)); }
        if (this.rng) out = out.slice(this.rng[0], this.rng[1] + 1);
        if (this.lim) out = out.slice(0, this.lim);
      }
      if (this.op !== 'select') save(d);
      const count = this.cnt ? out.length : null;
      if (this.one) { if (!out.length && this.one === 'single') return { data: null, error: { message: 'no rows', code: 'PGRST116' } }; return { data: out[0] || null, error: null, count }; }
      return { data: this.head ? null : JSON.parse(JSON.stringify(out)), error: null, count };
    }
  }
  const user = { id: UID, email: 'test@example.com' };
  const listeners = [];
  const factors = () => JSON.parse(localStorage.getItem('fake-mfa') || '[]');
  const auth = {
    onAuthStateChange(fn) { listeners.push(fn); setTimeout(() => fn('INITIAL_SESSION', localStorage.getItem('fake-out') ? null : { user, access_token: 't' }), 0); return { data: { subscription: { unsubscribe() {} } } }; },
    async getSession() { return { data: { session: { user, access_token: 't' } } }; },
    async getUser() { return { data: { user }, error: null }; },
    async signInWithPassword() { localStorage.removeItem('fake-out'); return { data: { user, session: {} }, error: null }; },
    async signOut() { localStorage.setItem('fake-out', '1'); listeners.forEach((f) => f('SIGNED_OUT', null)); return { error: null }; },
    async updateUser() { return { data: { user }, error: null }; },
    async resetPasswordForEmail() { return { error: null }; },
    mfa: {
      async listFactors() { const f = factors(); return { data: { all: f, totp: f.filter((x) => x.status === 'verified') }, error: null }; },
      async enroll() { const f = factors(), id = uuid(); f.push({ id, factor_type: 'totp', status: 'unverified' }); localStorage.setItem('fake-mfa', JSON.stringify(f)); return { data: { id, totp: { qr_code: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>', secret: 'ABCDEF', uri: 'otpauth://x' } }, error: null }; },
      async challenge() { return { data: { id: 'c1' }, error: null }; },
      async verify({ factorId, code }) { if (code !== '123456') return { error: { message: 'Invalid code' } }; const f = factors().map((x) => (x.id === factorId ? { ...x, status: 'verified' } : x)); localStorage.setItem('fake-mfa', JSON.stringify(f)); sessionStorage.setItem('fake-aal', 'aal2'); return { data: {}, error: null }; },
      async unenroll({ factorId }) { localStorage.setItem('fake-mfa', JSON.stringify(factors().filter((x) => x.id !== factorId))); return { error: null }; },
      async getAuthenticatorAssuranceLevel() { const v = factors().some((x) => x.status === 'verified'); return { data: { currentLevel: sessionStorage.getItem('fake-aal') || 'aal1', nextLevel: v ? 'aal2' : 'aal1' }, error: null }; },
    },
  };
  const files = {};
  const storage = { from() { return {
    async upload(p, blob) { files[p] = blob; return { data: { path: p }, error: null }; },
    async createSignedUrl(p) { return { data: { signedUrl: files[p] ? URL.createObjectURL(files[p]) : 'data:,' }, error: null }; },
    async createSignedUrls(ps) { return { data: ps.map((p) => ({ path: p, signedUrl: files[p] ? URL.createObjectURL(files[p]) : 'data:,' })), error: null }; },
    async remove(ps) { ps.forEach((p) => delete files[p]); return { data: [], error: null }; },
  }; } };
  window.supabase = { createClient: () => ({ from: (t) => new Q(t), rpc: async () => ({ data: null, error: null }), auth, storage }) };
  window.__fakeDb = { db, save, UID };
})();
