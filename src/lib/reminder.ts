// A daily 9 AM calendar reminder for the puzzle. Times carry no timezone, so it is 9 AM wherever the player is.
import { dateKey } from "./puzzle";

const TITLE = "UTTT+ daily puzzle";
const URL_ = "https://utttplus.com/puzzle";
const DETAILS = `Today's puzzle is ready: ${URL_}`;

/** Tomorrow's date as YYYYMMDD. */
const firstDay = (now: Date) => dateKey(new Date(now.getTime() + 86400000)).replaceAll("-", "");

export function googleCalendarUrl(now = new Date()): string {
  const day = firstDay(now);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: TITLE,
    details: DETAILS,
    dates: `${day}T090000/${day}T091000`,
    recur: "RRULE:FREQ=DAILY",
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function dailyReminderIcs(now = new Date()): string {
  const day = firstDay(now);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//UTTT+//Daily puzzle//EN",
    "BEGIN:VEVENT",
    "UID:daily-puzzle@utttplus.com",
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART:${day}T090000`,
    "DURATION:PT10M",
    "RRULE:FREQ=DAILY",
    `SUMMARY:${TITLE}`,
    `DESCRIPTION:${DETAILS}`,
    `URL:${URL_}`,
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${TITLE}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
