// Take one UTC calendar snapshot for the whole batch, including at a Monday rollover.
export function weeklyRound(date = new Date().toISOString().slice(0, 10)) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000")) {
    throw new Error("Expected YYYY-MM-DD");
  }
  const monday = new Date(date + "T00:00:00Z");
  if (!Number.isFinite(monday.getTime()) || monday.toISOString().slice(0, 10) !== date) {
    throw new Error("Invalid date");
  }
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  const week = monday.toISOString().slice(0, 10);
  const publicSeed = Number(week.replaceAll("-", ""));
  // Rehearsal only. YYYYMMDD fits in 30 bits. The high two bits select four
  // separate streams, placing the first tile in different quarters of the ID range.
  const seeds = [1, 2, 3].map((n) => publicSeed + n * 2 ** 30);
  return { week, publicSeed, seeds };
}
