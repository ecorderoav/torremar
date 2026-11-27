// Accounts and online games with Supabase (auth + Postgres + realtime). Everything that changes a game goes
// through the SQL functions of docs/supabase.sql, so the server keeps the clocks and the ratings.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

let sb = null, user = null, profile = null, ready = null;
const listeners = new Set();
export const configured = () => !!(SUPABASE_URL && SUPABASE_ANON_KEY);
export const me = () => user;
export const myProfile = () => profile;
export const client = () => sb;
export function onAuth(cb) { listeners.add(cb); return () => listeners.delete(cb); }
const emit = () => listeners.forEach(cb => { try { cb(user, profile); } catch (e) { console.error(e); } });

function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('No se pudo cargar ' + src)); document.head.appendChild(s); });
}
// start Supabase once; resolves even if it is not configured
export function init() {
  if (ready) return ready;
  ready = (async () => {
    if (!configured()) return false;
    if (!window.supabase) await loadScript(new URL('./vendor/supabase.js', import.meta.url).href);
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });
    const { data } = await sb.auth.getSession();
    user = data.session ? data.session.user : null;
    if (user) profile = await getProfile(user.id);
    sb.auth.onAuthStateChange(async (ev, session) => {
      const was = user && user.id;
      user = session ? session.user : null;
      if (user && user.id !== was) profile = await getProfile(user.id);
      if (!user) profile = null;
      emit();
    });
    return true;
  })().catch(e => { console.error(e); return false; });
  return ready;
}
const need = () => { if (!sb) throw new Error('Las cuentas no están configuradas.'); };
const fail = error => { if (error) throw new Error(spanishError(error.message || String(error))); };
function spanishError(m) {
  if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/already registered|already exists/i.test(m)) return 'Ya existe una cuenta con ese correo.';
  if (/Password should be at least/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres.';
  if (/Email not confirmed/i.test(m)) return 'Confirma tu correo: te hemos enviado un enlace.';
  if (/rate limit/i.test(m)) return 'Demasiados intentos. Espera un momento.';
  if (/duplicate key.*username|profiles_username/i.test(m)) return 'Ese nombre de usuario ya está cogido.';
  if (/out of sync|ply/i.test(m)) return 'La partida ha cambiado. Recargando…';
  return m;
}

// ---------------- auth ----------------
export async function signUp(email, password, username) {
  need();
  const { data, error } = await sb.auth.signUp({ email, password, options: { data: { username }, emailRedirectTo: location.origin + location.pathname } });
  fail(error);
  return { needsConfirm: !data.session };
}
export async function signIn(email, password) { need(); const { error } = await sb.auth.signInWithPassword({ email, password }); fail(error); }
export async function signOut() { need(); await sb.auth.signOut(); }
export async function resetPassword(email) { need(); const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); fail(error); }

// ---------------- profiles ----------------
export async function getProfile(id) {
  need();
  const { data, error } = await sb.from('profiles').select('*').eq('id', id).maybeSingle();
  fail(error); return data;
}
export async function updateProfile(fields) {
  need(); if (!user) throw new Error('Inicia sesión primero.');
  const { data, error } = await sb.from('profiles').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', user.id).select().single();
  fail(error); profile = data; emit(); return data;
}
let pushT = null;
// learning progress travels in profiles.data (debounced)
export function pushProgress(data) {
  if (!sb || !user) return;
  clearTimeout(pushT);
  pushT = setTimeout(() => { sb.from('profiles').update({ data, updated_at: new Date().toISOString() }).eq('id', user.id).then(({ error }) => { if (error) console.warn(error.message); }); }, 1500);
}
export async function searchProfiles(q) {
  need();
  const { data, error } = await sb.from('profiles').select('id, username, avatar, country, rating').ilike('username', `%${q.replace(/[%_]/g, '')}%`).limit(20);
  fail(error); return data || [];
}
export async function leaderboard(n = 10) {
  need();
  const { data, error } = await sb.from('profiles').select('id, username, avatar, country, rating, games_played').gt('games_played', 0).order('rating', { ascending: false }).limit(n);
  fail(error); return data || [];
}

// ---------------- games ----------------
const GAME_COLS = '*, w:profiles!games_white_fkey(id, username, avatar, country, rating), b:profiles!games_black_fkey(id, username, avatar, country, rating)';
export async function createGame(timeMin, incSec, color) {
  need(); if (!user) throw new Error('Inicia sesión para jugar online.');
  const { data, error } = await sb.rpc('create_game', { p_time: Math.round(timeMin * 60000), p_inc: Math.round(incSec * 1000), p_color: color });
  fail(error); return data;
}
export async function openGames() {
  need();
  const { data, error } = await sb.from('games').select(GAME_COLS).eq('status', 'waiting').order('created_at', { ascending: false }).limit(30);
  fail(error); return data || [];
}
export async function myGames(uid, n = 15) {
  need();
  const id = uid || (user && user.id); if (!id) return [];
  const { data, error } = await sb.from('games').select(GAME_COLS).or(`white.eq.${id},black.eq.${id}`).in('status', ['playing', 'finished']).order('updated_at', { ascending: false }).limit(n);
  fail(error); return data || [];
}
export async function getGame(id) {
  need();
  const { data, error } = await sb.from('games').select(GAME_COLS).eq('id', id).maybeSingle();
  fail(error); return data;
}
const rpc = async (fn, args) => { need(); const { data, error } = await sb.rpc(fn, args); fail(error); return data; };
export const joinGame = id => rpc('join_game', { p_id: id });
export const sendMove = (id, uci, ply) => rpc('make_move', { p_id: id, p_uci: uci, p_ply: ply });
export const resign = id => rpc('resign_game', { p_id: id });
export const offerDraw = id => rpc('offer_draw', { p_id: id });
export const answerDraw = (id, accept) => rpc('answer_draw', { p_id: id, p_accept: accept });
export const claimTimeout = id => rpc('claim_timeout', { p_id: id });
export const abortGame = id => rpc('abort_game', { p_id: id });
export const finishGame = (id, result, reason) => rpc('finish_game', { p_id: id, p_result: result, p_reason: reason });

// realtime: calls cb(row) on every change of the game (with a polling fallback)
export function watchGame(id, cb) {
  need();
  let alive = true, last = '';
  const deliver = async () => { if (!alive) return; try { const g = await getGame(id); const k = g && (g.updated_at + g.ply + g.status + g.draw_offer); if (g && k !== last) { last = k; cb(g); } } catch (e) { } };
  const ch = sb.channel('game-' + id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${id}` }, () => deliver()).subscribe();
  const poll = setInterval(deliver, 4000);
  return () => { alive = false; clearInterval(poll); sb.removeChannel(ch); };
}
export function watchLobby(cb) {
  need();
  const ch = sb.channel('lobby').on('postgres_changes', { event: '*', schema: 'public', table: 'games' }, () => cb()).subscribe();
  const poll = setInterval(cb, 8000);
  return () => { clearInterval(poll); sb.removeChannel(ch); };
}
