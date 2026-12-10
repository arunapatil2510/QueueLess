export const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const kolkataDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Return a YYYY-MM-DD date key in the Asia/Kolkata timezone.
 */
export function getTodayDateKey(date = new Date()) {
  return kolkataDateFormatter.format(date);
}
