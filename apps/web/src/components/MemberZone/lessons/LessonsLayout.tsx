"use client";

import { useTranslations } from "next-intl";
import React, { useState } from "react";

import { cn } from "@/utilities/ui";
import { SegmentedControl } from "../SegmentedControl";

type View = "schedule" | "mine";

/**
 * The layout of Lessen. Wide: Ingeschreven above the Rooster, with Credits and Gevolgde lessen
 * in a narrower column on the right. Smaller: one column with Credits on top. Phones also get
 * the Rooster / Mijn lessen switch (MemberLessonsApp). Every part is in the page once; only CSS
 * decides where.
 */
export function LessonsLayout({
    credits,
    schedule,
    enrolled,
    hasEnrolled,
    followed,
}: {
    credits: React.ReactNode;
    schedule: React.ReactNode;
    enrolled: React.ReactNode;
    /** Without bookings only phones show Ingeschreven: there it explains the empty view. */
    hasEnrolled: boolean;
    followed: React.ReactNode;
}) {
    const t = useTranslations("lessons.overview");
    const [view, setView] = useState<View>("schedule");
    const hideOnPhone = (part: View) => view !== part && "max-md:hidden";

    return (
        <div className="grid grid-cols-1 gap-space-24 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_380px]">
            {credits && (
                <div className="min-w-0 lg:col-start-2 lg:row-start-1">
                    {credits}
                </div>
            )}
            <SegmentedControl
                ariaLabel={t("view")}
                options={[
                    { value: "schedule", label: t("schedule") },
                    { value: "mine", label: t("myLessons") },
                ]}
                value={view}
                onChange={(value) =>
                    setView(value === "mine" ? "mine" : "schedule")
                }
                className="md:hidden"
            />
            <div className="flex min-w-0 flex-col gap-space-24 lg:col-start-1 lg:row-span-2 lg:row-start-1">
                <div
                    className={cn(
                        "min-w-0",
                        hideOnPhone("mine"),
                        !hasEnrolled && "md:hidden",
                    )}
                >
                    {enrolled}
                </div>
                <div className={cn("min-w-0", hideOnPhone("schedule"))}>
                    {schedule}
                </div>
            </div>
            <div
                className={cn(
                    "min-w-0 lg:col-start-2",
                    credits ? "lg:row-start-2" : "lg:row-start-1",
                    hideOnPhone("mine"),
                )}
            >
                {followed}
            </div>
        </div>
    );
}
