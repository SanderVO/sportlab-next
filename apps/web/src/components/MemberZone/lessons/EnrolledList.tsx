"use client";

import { useTranslations } from "next-intl";
import React, { useState } from "react";

import { buttonClasses } from "../styles";

/**
 * The groups of Ingeschreven. On wide screens it starts with the first few lessons and a button
 * for the rest; the rows hide themselves through `data-expanded`. Phones always show all.
 */
export function EnrolledList({
    total,
    shown,
    children,
}: {
    total: number;
    /** How many lessons show while collapsed. */
    shown: number;
    children: React.ReactNode;
}) {
    const t = useTranslations("lessons.enrolled");
    const [expanded, setExpanded] = useState(false);

    return (
        <div
            data-expanded={expanded}
            className="group/enrolled flex flex-col gap-space-16 max-md:gap-2"
        >
            {children}
            {total > shown && (
                <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpanded(!expanded)}
                    className={buttonClasses(
                        "ghost-light",
                        "self-start max-md:hidden",
                    )}
                >
                    {expanded
                        ? t("showLess")
                        : t("showAll", { count: String(total) })}
                </button>
            )}
        </div>
    );
}
