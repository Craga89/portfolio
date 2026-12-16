// When the site snows: 1 December to 6 January, by the visitor's own date.

/** @param {Date} [now] */
export function snowSeason(now = new Date()) {
  return now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
}

/**
 * The line under the clock in season: a countdown, then the day itself, then the new year.
 * @param {Date} [now]
 */
export function festiveLine(now = new Date()) {
  const d = now.getDate();
  if (now.getMonth() === 0) return 'Happy new year';
  if (d < 24) return `${25 - d} day${25 - d === 1 ? '' : 's'} until Christmas`;
  if (d === 24) return 'Christmas Eve';
  if (d === 25) return 'Merry Christmas';
  return 'Happy holidays';
}
