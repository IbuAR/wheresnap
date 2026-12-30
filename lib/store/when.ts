/** "Today, 19:42", "Yesterday, 11:30" or "28 Dec 2026, 09:14", in local time. */
export function whenLabel(time: number, now = Date.now()): string {
  const date = new Date(time);
  const clock = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const day = (d: Date) => d.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (day(date) === day(new Date(now))) return `Today, ${clock}`;
  if (day(date) === day(yesterday)) return `Yesterday, ${clock}`;
  return `${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${clock}`;
}
