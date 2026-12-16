// When the site snows: 1 December to 6 January, by the visitor's own date.

/** @param {Date} [now] */
export function snowSeason(now = new Date()) {
  return now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
}
