/** Hours as printed on the contact page and in the footer of the current site. To be confirmed by the practice. */
export type Day = { name: string; short: string; slots: [number, number][] };
export const WEEK: Day[] = [
  { name: 'Montag', short: 'Mo', slots: [[8, 12], [13, 17]] },
  { name: 'Dienstag', short: 'Di', slots: [[12, 18]] },
  { name: 'Mittwoch', short: 'Mi', slots: [[9, 15]] },
  { name: 'Donnerstag', short: 'Do', slots: [[12, 18]] },
  { name: 'Freitag', short: 'Fr', slots: [[8, 12], [13, 17]] },
  { name: 'Samstag', short: 'Sa', slots: [[9, 13]] },
  { name: 'Sonntag', short: 'So', slots: [] },
];
export const SPAN = { from: 8, to: 18 };
export const clock = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

/** Weekday (0 = Monday) and decimal hour in Vienna, wherever the visitor is. */
export function viennaNow(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Vienna', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
  return { day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday), hour: +p.hour + +p.minute / 60 };
}

export function status(day: number, hour: number): { open: boolean; text: string } {
  const now = WEEK[day].slots.find(([a, b]) => hour >= a && hour < b);
  if (now) return { open: true, text: `Jetzt geöffnet bis ${clock(now[1])}` };
  const later = WEEK[day].slots.find(([a]) => a > hour);
  if (later) return { open: false, text: `Öffnet heute um ${clock(later[0])}` };
  for (let i = 1; i <= 7; i++) {
    const d = WEEK[(day + i) % 7];
    if (d.slots.length) return { open: false, text: `Öffnet ${i === 1 ? 'morgen' : d.name} um ${clock(d.slots[0][0])}` };
  }
  return { open: false, text: 'Derzeit geschlossen' };
}
