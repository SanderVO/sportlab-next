import { expect, test } from "@playwright/test";

import {
    dayKey,
    dayPart,
    getWeek,
    isSameDay,
    parseWeek,
    pickDay,
    shiftWeek,
} from "../src/memberZone/calendar";
import { getBookingState } from "../src/utilities/bookingRules";
import type { CreditBalance } from "../src/utilities/credits";

/** The tests of the pure calendar rules: no page, no server, no database. */

test.describe("Week keys", () => {
    test("a week runs Monday to Sunday with ISO keys and Dutch day params", () => {
        const week = getWeek(new Date("2026-11-04T11:00:00Z"));

        expect(week.key).toBe("2026-W45");
        expect(week.start).toEqual(new Date("2026-11-01T23:00:00.000Z"));
        expect(week.end).toEqual(new Date("2026-11-08T22:59:59.999Z"));
        expect(week.days.map((day) => [day.key, day.dayParam])).toEqual([
            ["2026-11-02", "ma"],
            ["2026-11-03", "di"],
            ["2026-11-04", "wo"],
            ["2026-11-05", "do"],
            ["2026-11-06", "vr"],
            ["2026-11-07", "za"],
            ["2026-11-08", "zo"],
        ]);
        expect(week.days[0].date).toEqual(new Date("2026-11-01T23:00:00.000Z"));
        expect(week.days[6].date).toEqual(new Date("2026-11-07T23:00:00.000Z"));

        // Any moment of the same week gives the same week, also just after local midnight.
        for (const moment of [
            "2026-11-01T23:00:00.000Z",
            "2026-11-04T11:00:00Z",
            "2026-11-08T22:59:59.999Z",
        ]) {
            expect(getWeek(new Date(moment)).key).toBe("2026-W45");
        }
    });

    test("the last week of 2026 is W53 and 2027 starts at W01", () => {
        expect(getWeek(new Date("2026-12-28T12:00:00Z")).key).toBe("2026-W53");
        const w53 = getWeek(new Date("2026-12-31T12:00:00Z"));

        expect(w53.key).toBe("2026-W53");
        expect(w53.start).toEqual(new Date("2026-12-27T23:00:00.000Z"));
        expect(w53.end).toEqual(new Date("2027-01-03T22:59:59.999Z"));
        // Sunday evening of W53 is still W53, Monday morning is W01.
        expect(getWeek(new Date("2027-01-03T22:30:00Z")).key).toBe("2026-W53");

        const w01 = getWeek(new Date("2027-01-04T12:00:00Z"));

        expect(w01.key).toBe("2027-W01");
        expect(w01.start).toEqual(new Date("2027-01-03T23:00:00.000Z"));
        expect(w01.end).toEqual(new Date("2027-01-10T22:59:59.999Z"));
    });

    test("shiftWeek crosses the turn of the year and any other week", () => {
        const w53 = parseWeek("2026-W53", new Date("2026-06-01T12:00:00Z"));

        expect(shiftWeek(w53, 1).key).toBe("2027-W01");
        expect(shiftWeek(w53, -1).key).toBe("2026-W52");
        expect(shiftWeek(shiftWeek(w53, 1), -1).key).toBe("2026-W53");
        expect(shiftWeek(w53, 0).key).toBe("2026-W53");

        const next = shiftWeek(w53, 1);

        expect(next.start).toEqual(new Date("2027-01-03T23:00:00.000Z"));
    });
});

test.describe("Daylight saving", () => {
    test("the week of the spring change keeps its local midnights", () => {
        // 29 March 2026: the clock jumps from 02:00 to 03:00.
        const week = getWeek(new Date("2026-03-25T12:00:00Z"));

        expect(week.key).toBe("2026-W13");
        expect(week.start).toEqual(new Date("2026-03-22T23:00:00.000Z"));
        // Local midnight of the Sunday is still on the old offset.
        expect(week.days[6].date).toEqual(new Date("2026-03-28T23:00:00.000Z"));
        expect(week.end).toEqual(new Date("2026-03-29T21:59:59.999Z"));

        // The skipped hour belongs to the same day, before and after the jump.
        expect(dayKey(new Date("2026-03-29T00:30:00Z"))).toBe("2026-03-29");
        expect(dayKey(new Date("2026-03-29T01:30:00Z"))).toBe("2026-03-29");
        expect(dayPart(new Date("2026-03-29T01:30:00Z"))).toBe("morning");
    });

    test("the week of the autumn change keeps its local midnights", () => {
        // 25 October 2026: the clock jumps back from 03:00 to 02:00.
        const week = getWeek(new Date("2026-10-21T12:00:00Z"));

        expect(week.key).toBe("2026-W43");
        expect(week.start).toEqual(new Date("2026-10-18T22:00:00.000Z"));
        expect(week.days[6].date).toEqual(new Date("2026-10-24T22:00:00.000Z"));
        expect(week.end).toEqual(new Date("2026-10-25T22:59:59.999Z"));

        // The repeated hour belongs to the same day: 00:30 UTC is 02:30 CEST, an hour later
        // the clock has jumped back and 01:30 UTC is 02:30 CET, the same evening of that day.
        expect(dayKey(new Date("2026-10-25T00:30:00Z"))).toBe("2026-10-25");
        expect(dayKey(new Date("2026-10-25T01:30:00Z"))).toBe("2026-10-25");
        expect(dayPart(new Date("2026-10-25T01:30:00Z"))).toBe("morning");

        // Shifting a week across the change lands on the new offset.
        const next = shiftWeek(week, 1);

        expect(next.key).toBe("2026-W44");
        expect(next.start).toEqual(new Date("2026-10-25T23:00:00.000Z"));
    });
});

test.describe("Day keys and parts", () => {
    test("days are read in Amsterdam, whatever the UTC clock says", () => {
        // 23:30 UTC is already the next local day; 22:30 UTC is not.
        expect(dayKey(new Date("2026-11-04T22:30:00Z"))).toBe("2026-11-04");
        expect(dayKey(new Date("2026-11-04T23:30:00Z"))).toBe("2026-11-05");
        expect(
            isSameDay(
                new Date("2026-11-04T23:30:00Z"),
                new Date("2026-11-05T00:30:00Z"),
            ),
        ).toBe(true);
        expect(
            isSameDay(
                new Date("2026-11-04T22:30:00Z"),
                new Date("2026-11-04T23:30:00Z"),
            ),
        ).toBe(false);
    });

    test("the part of the day changes at noon and six", () => {
        expect(dayPart(new Date("2026-11-04T10:59:00Z"))).toBe("morning");
        expect(dayPart(new Date("2026-11-04T11:00:00Z"))).toBe("afternoon");
        expect(dayPart(new Date("2026-11-04T16:59:00Z"))).toBe("afternoon");
        expect(dayPart(new Date("2026-11-04T17:00:00Z"))).toBe("evening");
    });
});

test.describe("Week params", () => {
    const now = new Date("2026-11-04T11:00:00Z");

    test("a well-formed param gives its week, with or without spaces", () => {
        expect(parseWeek("2026-W45", now).key).toBe("2026-W45");
        expect(parseWeek(" 2026-W45 ", now).key).toBe("2026-W45");
        expect(parseWeek("2026-W01", now).start).toEqual(
            new Date("2025-12-28T23:00:00.000Z"),
        );
        // 2026 is one of the years that really has a 53rd week.
        expect(parseWeek("2026-W53", now).key).toBe("2026-W53");
    });

    test("anything invalid gives the current week", () => {
        const current = getWeek(now);

        for (const param of [
            undefined,
            "",
            "2026-W54",
            "2026-W00",
            "2026-W1",
            "26-W45",
            "2026-w45",
            "2026-W45x",
            "week45",
            "2027-W53", // 2027 has no W53.
            "2025-W53", // 2025 has no W53 either.
        ]) {
            expect(parseWeek(param, now)).toEqual(current);
        }
    });
});

test.describe("The day the calendar shows", () => {
    const week = getWeek(new Date("2026-11-04T11:00:00Z")); // Wednesday noon.
    const now = new Date("2026-11-04T11:00:00Z");

    /** A lesson on a day of November 2026, from one UTC hour to the next. */
    const on = (day: number, startUtc: string, endUtc: string) => ({
        startDate: `2026-11-${String(day).padStart(2, "0")}T${startUtc}:00:00.000Z`,
        endDate: `2026-11-${String(day).padStart(2, "0")}T${endUtc}:00:00.000Z`,
    });

    test("the param wins, also for a day without lessons", () => {
        for (const [dayParam, key] of [
            ["ma", "2026-11-02"],
            ["vr", "2026-11-06"],
            ["zo", "2026-11-08"],
        ] as const) {
            const day = pickDay({ week, dayParam, lessons: [], now });

            expect(day.dayParam).toBe(dayParam);
            expect(day.key).toBe(key);
        }

        // An unknown code falls through to the default.
        expect(pickDay({ week, dayParam: "xx", lessons: [], now }).key).toBe(
            "2026-11-04",
        );
    });

    test("today while it still has a lesson, otherwise the next day with one", () => {
        // Today (Wednesday) still has an evening lesson.
        expect(
            pickDay({ week, lessons: [on(4, "17", "18")], now }).dayParam,
        ).toBe("wo");

        // Today is over, Thursday and Saturday still have one: the next day wins.
        const thursdayAndSaturday = [
            on(4, "08", "09"),
            on(5, "17", "18"),
            on(7, "10", "11"),
        ];

        expect(
            pickDay({ week, lessons: thursdayAndSaturday, now }).dayParam,
        ).toBe("do");

        // Skip today's own ended lesson and land on the first day still to come.
        expect(
            pickDay({
                week,
                lessons: [on(4, "08", "09"), on(7, "10", "11")],
                now,
            }).dayParam,
        ).toBe("za");
    });

    test("nothing left this week: today, or Monday in another week", () => {
        // Sunday evening, everything over: today is still in the week.
        const sundayEvening = new Date("2026-11-08T21:00:00Z");

        expect(
            pickDay({
                week,
                lessons: [on(6, "08", "09")],
                now: sundayEvening,
            }).dayParam,
        ).toBe("zo");

        // Today without a lesson to come still shows today.
        expect(
            pickDay({ week, lessons: [on(4, "08", "09")], now }).dayParam,
        ).toBe("wo");

        // Another week without anything to come shows its Monday.
        const pastWeek = shiftWeek(week, -1);

        expect(
            pickDay({
                week: pastWeek,
                lessons: [on(1, "08", "09")], // The Sunday of that week, long over.
                now,
            }).dayParam,
        ).toBe("ma");
    });

    test("another week opens on its first day that still has a lesson", () => {
        const nextWeek = shiftWeek(week, 1); // Monday 9 November.

        expect(pickDay({ week: nextWeek, lessons: [], now }).dayParam).toBe(
            "ma",
        );
        expect(
            pickDay({
                week: nextWeek,
                lessons: [on(13, "09", "10"), on(10, "17", "18")],
                now,
            }).dayParam,
        ).toBe("di");
        expect(
            pickDay({ week: nextWeek, lessons: [on(13, "09", "10")], now })
                .dayParam,
        ).toBe("vr");
    });
});

test.describe("A late cancellation can be taken up without a new credit", () => {
    const now = new Date("2026-11-04T11:00:00Z");
    const lesson = {
        type: "group",
        status: "open",
        startDate: "2026-11-04T12:00:00.000Z",
        endDate: "2026-11-04T13:00:00.000Z",
    } as const;
    const broke = {
        access: "active",
        planCredits: 8,
        adjustments: 0,
        left: 0,
    } as CreditBalance;
    const state = (
        overrides: Partial<Parameters<typeof getBookingState>[0]> = {},
    ) =>
        getBookingState({
            lesson,
            freeSpots: 4,
            credit: broke,
            now,
            ...overrides,
        });

    test("a late cancellation books again despite empty credits", () => {
        const lateCancelled = {
            status: "cancelled",
            cancelledAt: "2026-11-04T11:59:00.000Z", // One minute before the start.
        } as const;

        expect(state({ enrollment: lateCancelled })).toEqual({ kind: "open" });
        expect(state({ enrollment: lateCancelled, credit: null })).toEqual({
            kind: "open",
        });
        // The waitlist costs nothing either way.
        expect(state({ enrollment: lateCancelled, freeSpots: 0 })).toEqual({
            kind: "full",
        });
    });

    test("an on-time cancellation is refused like any booking without credits", () => {
        const cancelledInTime = {
            status: "cancelled",
            cancelledAt: "2026-11-04T11:50:00.000Z", // Ten minutes before the start.
        } as const;

        expect(state({ enrollment: cancelledInTime })).toEqual({
            kind: "refused",
            refusal: "noCredits",
        });
        expect(state()).toEqual({ kind: "refused", refusal: "noCredits" });
    });

    test("the offered spot still names the missing credit", () => {
        expect(
            state({
                enrollment: {
                    status: "waitlisted",
                    waitlistNotifiedAt: "2026-11-04T11:00:00.000Z",
                } as const,
            }),
        ).toEqual({ kind: "spotOffered", refusal: "noCredits" });
    });
});
