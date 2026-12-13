import { expect, it } from "vitest";

import { dayLabel, relativeTime } from "./relative-time";

const now = new Date("2026-12-13T12:00:00");

it("labels recent times relatively and old ones as null", () => {
  expect(relativeTime("2026-12-13T11:59:50", now.getTime())).toBe("هم‌اکنون");
  expect(relativeTime("2026-12-13T11:55:00", now.getTime())).toBe("۵ دقیقه پیش");
  expect(relativeTime("2026-12-13T09:00:00", now.getTime())).toBe("۳ ساعت پیش");
  expect(relativeTime("2026-12-10T09:00:00", now.getTime())).toBeNull();
});

it("groups days", () => {
  expect(dayLabel("2026-12-13T01:00:00", now)).toBe("امروز");
  expect(dayLabel("2026-12-12T23:00:00", now)).toBe("دیروز");
});
