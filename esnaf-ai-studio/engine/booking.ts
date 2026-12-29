import type { SiteSpec } from './spec.ts';
export type Booked = { slot_date: string; slot_time: string | null; item: string; details: Record<string, unknown> };
const min = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** Türkiye saatiyle bugünün tarihi ve dakikası. */
export function istanbulNow(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: +p.hour * 60 + +p.minute };
}
export const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
export const addDays = (s: string, n: number) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const MAX_AHEAD = 60;

/** Bir günün saatleri; her saat için boş kaynaklar (koltuk/danışman/masa). */
export function slotsFor(spec: SiteSpec, date: string, booked: Booked[], now = istanbulNow(), seats = 1) {
  if (!validDate(date) || date < now.date || date > addDays(now.date, MAX_AHEAD)) return [];
  const h = spec.hours.find((x) => x.day === new Date(date + 'T00:00:00Z').getUTCDay());
  if (!h || h.closed) return [];
  const resources = spec.booking.mode === 'table' ? spec.booking.tables.filter((t) => t.seats >= seats).map((t) => t.name) : Array.from({ length: spec.booking.capacity }, (_, i) => `k${i + 1}`);
  const out: { time: string; free: string[] }[] = [];
  let close = min(h.close); if (close <= min(h.open)) close = 1440;
  for (let t = min(h.open); t + spec.booking.slotMinutes <= close; t += spec.booking.slotMinutes) {
    if (date === now.date && t <= now.minutes + 15) continue;
    const time = hhmm(t), taken = new Set(booked.filter((b) => b.slot_date === date && b.slot_time === time).map((b) => b.item));
    out.push({ time, free: resources.filter((r) => !taken.has(r)) });
  }
  return out;
}
/** Konaklama: istenen aralığın her gecesinde boş oda sayısının en küçüğü. */
export function roomsLeft(stock: number, room: string, from: string, to: string, booked: Booked[]) {
  let left = stock;
  for (let d = from; d < to; d = addDays(d, 1)) left = Math.min(left, stock - booked.filter((b) => b.item === room && b.slot_date <= d && String(b.details.checkout ?? '') > d).length);
  return Math.max(0, left);
}
