// 遊樂場：每週全台排行榜（真的後台）
// 資料存在 Netlify Blobs（Netlify 內建的儲存空間，不用另外申請資料庫）。
//
// GET  /.netlify/functions/leaderboard?game=quiz&pid=xxx            → 本週前 10 名＋我的名次
// POST /.netlify/functions/leaderboard {game,score,low,nick,pid}    → 送出成績（只保留每人本週最佳）
// POST /.netlify/functions/leaderboard {action:"claim",pid}         → 領取上週前三名的「7 瓶 77 折」優惠券
//
// 週次以台灣時間計算，每週一 00:00 開始、週日 23:59 結算。

import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';

// 每週輪替一個遊戲（順序要和 index.html 的 ROT 一樣），以 2027/4/12 週一那週為第一週（台灣時間）
// 活動期間：4/15 00:00 開放，6/30 23:59 結束；期間外不收成績
const GAMES = ['merge', 'relay', 'stand', 'catch', 'beat', 'share'];
const ROT0 = Date.UTC(2027, 3, 11, 16);
export const OPEN = Date.UTC(2027, 3, 14, 16);
export const CLOSE = Date.UTC(2027, 5, 30, 16);
const WK = 7 * 864e5;
// 遊戲逐週解鎖：第 1 週開放第 1 個，第 2 週再加第 2 個……第 6 週起六個全開，開放後一直到活動結束
export const unlockedAt = (now = Date.now()) => GAMES.slice(0, Math.max(0, Math.min(GAMES.length, Math.floor((now - ROT0) / WK) + 1)));
// 每週指定一個「本週挑戰」遊戲：只有它有全台排行榜，每週只發 3 張券（第 1–6 週是新解鎖的遊戲，5/24 起六個遊戲輪流）
export const challengeAt = (now = Date.now()) => GAMES[((Math.floor((now - ROT0) / WK) % GAMES.length) + GAMES.length) % GAMES.length];
export const gameOfWeek = challengeAt;
const LOW = new Set(['relay']); // 時間越短越好的遊戲
const MAX_SCORE = 1e6;
const BAD = ['幹', '靠北', '白癡', '智障', '去死', '屌', '色情', '垃圾'];

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

// ISO 週次（台灣時間 UTC+8）
export function weekKey(now = Date.now()) {
  const d = new Date(now + 8 * 3600e3);
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}
// 本週結算時間（台灣時間下週一 00:00）
export function weekEnd(now = Date.now()) {
  const d = new Date(now + 8 * 3600e3);
  const day = d.getUTCDay() || 7;
  return Math.min(CLOSE, Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 8 - day) - 8 * 3600e3);
}

const cleanNick = (n) => {
  let s = String(n || '').replace(/[<>&"'`]/g, '').trim().slice(0, 8);
  if (!s || BAD.some((w) => s.includes(w))) s = '神秘玩家';
  return s;
};
const validPid = (p) => typeof p === 'string' && /^[a-z0-9]{8,40}$/i.test(p);

export function rank(entries, low) {
  return Object.entries(entries)
    .map(([pid, e]) => ({ pid, nick: e.nick, score: e.score, t: e.t }))
    .sort((a, b) => (low ? a.score - b.score : b.score - a.score) || a.t - b.t);
}
const couponCode = (pid, week, game) =>
  'CP77-' + createHash('sha256').update(`${pid}|${week}|${game}|${process.env.COUPON_SECRET || 'calpis'}`).digest('hex').slice(0, 8).toUpperCase();

export async function handle(req, store, now = Date.now()) {
  const url = new URL(req.url);
  const week = weekKey(now);

  if (req.method === 'GET') {
    const game = url.searchParams.get('game') || gameOfWeek(now);
    const pid = url.searchParams.get('pid') || '';
    if (!GAMES.includes(game)) return json({ error: 'bad_game' }, 400);
    const entries = (await store.get(`${week}/${game}`, { type: 'json' })) || {};
    const list = rank(entries, LOW.has(game));
    const i = list.findIndex((x) => x.pid === pid);
    return json({
      week, game, unlocked: unlockedAt(now), challenge: challengeAt(now), endsAt: weekEnd(now), low: LOW.has(game), players: list.length,
      top: list.slice(0, 10).map((x, k) => ({ rank: k + 1, nick: x.nick, score: x.score, me: x.pid === pid })),
      me: i >= 0 ? { rank: i + 1, score: list[i].score } : null,
    });
  }

  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const body = await req.json().catch(() => ({}));
  if (!validPid(body.pid)) return json({ error: 'bad_pid' }, 400);

  // 領取所有已結算週次（含活動最後一週）的「本週挑戰」前三名優惠券（每週 3 張）
  if (body.action === 'claim') {
    const got = [];
    for (let w = 0; ROT0 + w * WK < CLOSE; w++) {
      const start = ROT0 + w * WK;
      if (Math.min(CLOSE, start + WK) > now) break; // 還沒結算
      const prev = weekKey(start + 3600e3);
      for (const game of [challengeAt(start + 3600e3)]) {
        const entries = (await store.get(`${prev}/${game}`, { type: 'json' })) || {};
        const list = rank(entries, LOW.has(game));
        const i = list.findIndex((x) => x.pid === body.pid);
        if (i >= 0 && i < 3) got.push({ game, week: prev, rank: i + 1, code: couponCode(body.pid, prev, game) });
      }
    }
    return json({ coupons: got });
  }

  // 送出成績
  const game = body.game;
  const score = Number(body.score);
  if (!GAMES.includes(game)) return json({ error: 'bad_game' }, 400);
  if (now < OPEN || now >= CLOSE) return json({ error: 'closed' }, 400);
  if (game !== challengeAt(now)) return json({ error: 'not_challenge', challenge: challengeAt(now) }, 400);
  if (!Number.isFinite(score) || score <= 0 || score > MAX_SCORE) return json({ error: 'bad_score' }, 400);

  // 同一個人 3 秒內只能送一次
  const rl = `rate/${body.pid}`;
  const last = Number(await store.get(rl)) || 0;
  if (now - last < 3000) return json({ error: 'too_fast' }, 429);
  await store.set(rl, String(now));

  const key = `${week}/${game}`;
  const low = LOW.has(game);
  const entries = (await store.get(key, { type: 'json' })) || {};
  const old = entries[body.pid];
  const better = !old || (low ? score < old.score : score > old.score);
  if (better) entries[body.pid] = { nick: cleanNick(body.nick), score: Math.round(score * 100) / 100, t: now };
  else entries[body.pid].nick = cleanNick(body.nick);
  await store.setJSON(key, entries);

  const list = rank(entries, low);
  const i = list.findIndex((x) => x.pid === body.pid);
  return json({ ok: true, improved: better, rank: i + 1, players: list.length });
}

export default async (req) => handle(req, getStore({ name: 'calpis-leaderboard', consistency: 'strong' }));
