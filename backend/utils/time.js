import { startOfDay, addHours, isAfter } from 'date-fns';
import dateFnsTz from 'date-fns-tz';

const { utcToZonedTime, format } = dateFnsTz;
const TZ = process.env.APP_TIMEZONE || 'Asia/Colombo';

/**
 * Get current time in configured timezone
 */
export const nowZoned = () => {
  return utcToZonedTime(new Date(), TZ);
};

/**
 * Get 8 AM cutoff for a given date in configured timezone
 */
export const eightAMCutoffFor = (date = new Date()) => {
  const zoned = utcToZonedTime(date, TZ);
  const sod = startOfDay(zoned);
  return addHours(sod, 8);
};

/**
 * Check if current time is after 8 AM cutoff
 */
export const isAfterEightAM = () => {
  const now = nowZoned();
  const cutoff = eightAMCutoffFor(now);
  return isAfter(now, cutoff);
};

/**
 * Get the start of the “current day” considering 8 AM cutoff
 */
export const forDateConsidering8AM = () => {
  const now = nowZoned();
  const cutoff = eightAMCutoffFor(now);
  const base = isAfter(now, cutoff)
    ? new Date(now.getTime() + 24 * 3600 * 1000)
    : now;

  const d = utcToZonedTime(base, TZ);
  d.setHours(0, 0, 0, 0);
  return d;
};

/**
 * Format a date in the configured timezone
 */
export const formatZonedDate = (date) => {
  return format(utcToZonedTime(date, TZ), 'yyyy-MM-dd HH:mm:ssXXX', { timeZone: TZ });
};
