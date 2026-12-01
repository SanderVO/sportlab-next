"use client";

import type { Header } from "@/payload-types";
import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink } from "./NavLink";

type DropdownMenuProps = {
    hiddenItems: NonNullable<Header["navItems"]>;
    linkClassName: string;
};

/** "Meer": the nav items that are not initially visible, in a charcoal band under the header. */
export function DropdownMenu({ hiddenItems, linkClassName }: DropdownMenuProps) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [dropdownTop, setDropdownTop] = useState<number | null>(null);
    const triggerRef = useRef<HTMLDivElement>(null);
    const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const updateDropdownTop = useCallback(() => {
        if (!triggerRef.current) {
            return;
        }

        const headerEl = triggerRef.current.closest("header");

        if (headerEl) {
            const headerRect = headerEl.getBoundingClientRect();
            setDropdownTop(headerRect.bottom);
            return;
        }

        const triggerRect = triggerRef.current.getBoundingClientRect();
        setDropdownTop(triggerRect.bottom);
    }, []);

    const openDropdown = useCallback(() => {
        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current);
            closeTimeoutRef.current = null;
        }

        updateDropdownTop();
        setIsDropdownOpen(true);
    }, [updateDropdownTop]);

    const closeDropdown = useCallback(() => {
        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current);
            closeTimeoutRef.current = null;
        }

        setIsDropdownOpen(false);
    }, []);

    const scheduleCloseDropdown = useCallback(() => {
        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current);
        }

        closeTimeoutRef.current = setTimeout(() => {
            setIsDropdownOpen(false);
            closeTimeoutRef.current = null;
        }, 180);
    }, []);

    useEffect(() => {
        if (!isDropdownOpen) {
            return;
        }

        updateDropdownTop();

        window.addEventListener("resize", updateDropdownTop);
        window.addEventListener("scroll", updateDropdownTop, {
            passive: true,
        });

        return () => {
            window.removeEventListener("resize", updateDropdownTop);
            window.removeEventListener("scroll", updateDropdownTop);
        };
    }, [isDropdownOpen, updateDropdownTop]);

    useEffect(() => {
        return () => {
            if (closeTimeoutRef.current) {
                clearTimeout(closeTimeoutRef.current);
            }
        };
    }, []);

    if (!hiddenItems || hiddenItems.length === 0) {
        return null;
    }

    return (
        <div
            ref={triggerRef}
            className="relative"
            onMouseEnter={openDropdown}
            onMouseLeave={scheduleCloseDropdown}
            onFocusCapture={openDropdown}
            onBlurCapture={(event) => {
                if (
                    !event.currentTarget.contains(
                        event.relatedTarget as Node | null,
                    )
                ) {
                    scheduleCloseDropdown();
                }
            }}
        >
            <button
                className={`${linkClassName} inline-flex cursor-pointer items-center gap-1.5 bg-transparent`}
                onClick={() => {
                    if (isDropdownOpen) {
                        closeDropdown();
                        return;
                    }

                    openDropdown();
                }}
                type="button"
                aria-expanded={isDropdownOpen}
                aria-haspopup="true"
            >
                Meer
                <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    aria-hidden="true"
                    className={isDropdownOpen ? "rotate-180" : undefined}
                >
                    <path
                        d="M2.5 4.5 6 8l3.5-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </button>

            {isDropdownOpen && dropdownTop !== null && (
                <div
                    className="tone-chrome fixed inset-x-0 z-50 border-t border-line-panel bg-charcoal py-4"
                    style={{ top: dropdownTop }}
                    onMouseEnter={openDropdown}
                    onMouseLeave={scheduleCloseDropdown}
                >
                    <div className="hp-wrap flex flex-wrap items-center justify-end gap-x-7 gap-y-3">
                        {hiddenItems.map(({ link }, index: number) => (
                            <NavLink
                                key={index}
                                link={link}
                                className={linkClassName}
                                onClick={closeDropdown}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
