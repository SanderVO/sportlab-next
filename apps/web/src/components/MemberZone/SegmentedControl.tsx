"use client";

import React from "react";

import { cn } from "@/utilities/ui";
import type { ChipOption } from "./ChipGroup";
import { focusRing } from "./styles";

/**
 * A segmented control (`.app-seg`) for two or more options (e.g. the app's Rooster / Mijn
 * lessen split): 44px buttons in a pill track, the chosen one on `surface-field` with a
 * `control-border` edge. One choice, like ChipGroup but all options visible at once.
 */
export function SegmentedControl({
    options,
    value,
    onChange,
    ariaLabel,
    className,
}: {
    options: readonly ChipOption[];
    value?: string | null;
    onChange: (value: string) => void;
    /** Names the group for screen readers, e.g. "Kies een weergave". */
    ariaLabel?: string;
    className?: string;
}) {
    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className={cn(
                "flex gap-[3px] rounded-[10px] bg-surface-card p-[3px]",
                className,
            )}
        >
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                    className={cn(
                        "h-11 flex-1 cursor-pointer rounded-[7px] border border-transparent bg-transparent type-button text-text-body",
                        "aria-pressed:border-control-border aria-pressed:bg-surface-field aria-pressed:text-text-strong",
                        focusRing,
                    )}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}
