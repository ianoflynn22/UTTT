import { expect, it } from "vitest";
import { dailyReminderIcs, googleCalendarUrl } from "./reminder";

const now = new Date("2026-12-31T16:05:09.123Z");

it("starts the calendar file tomorrow at 9 AM local time and repeats daily", () => {
  const ics = dailyReminderIcs(now);
  expect(ics).toContain("DTSTAMP:20261231T160509Z\r\n");
  expect(ics).toContain("DTSTART:20270101T090000\r\n");
  expect(ics).toContain("RRULE:FREQ=DAILY\r\n");
  expect(ics.split("\r\n").every((l) => l.length <= 75)).toBe(true);
});

it("fills in the same reminder for Google Calendar", () => {
  const q = new URL(googleCalendarUrl(now)).searchParams;
  expect(q.get("dates")).toBe("20270101T090000/20270101T091000");
  expect(q.get("recur")).toBe("RRULE:FREQ=DAILY");
});
