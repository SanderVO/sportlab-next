"use client";

import React from "react";

import { cn } from "@/utilities/ui";
import { focusRing } from "./styles";

export type ChipOption = {
    value: string;
    label: string;
    /** When the label is in another language than the page. */
    lang?: string;
};

/**
 * A row of filter chips (`.app-chips-row`): 44px pill buttons, one choice, the chosen one
 * filled. Wraps on the web and scrolls sideways on phones, where the row bleeds into the
 * card padding so the chips run to the edges.
 */
export function ChipGroup({
    options,
    value,
    onChange,
    ariaLabel,
    className,
}: {
    options: readonly ChipOption[];
    /** The chosen value, or none. */
    value?: string | null;
    onChange: (value: string) => void;
    /** Names the group for screen readers, e.g. "Filter op type". */
    ariaLabel?: string;
    className?: string;
}) {
    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className={cn(
                "flex flex-wrap gap-2 max-md:-mx-space-22 max-md:flex-nowrap max-md:overflow-x-auto max-md:px-space-22 max-md:py-0.5",
                className,
            )}
        >
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    lang={option.lang}
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                    className={cn(
                        "inline-flex h-11 cursor-pointer items-center whitespace-nowrap rounded-pill border border-control-border bg-transparent px-4 type-button text-text-strong",
                        "aria-pressed:border-surface-inverse aria-pressed:bg-surface-inverse aria-pressed:text-on-inverse",
                        focusRing,
                    )}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}
