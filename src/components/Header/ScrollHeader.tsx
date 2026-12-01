"use client";

import { cn } from "@/utilities/ui";
import { useEffect, useRef, useState } from "react";
import { useHeaderState } from "./HeaderContext";

/**
 * SiteChrome header (`.hp-site-header.hp-on-dark`): always dark. Over a hero
 * it is transparent until the page has scrolled 10px, then solid charcoal;
 * pages without a hero use the solid state. No drop shadow.
 */
export function ScrollHeader({ children }: { children: React.ReactNode }) {
    const { hasHero } = useHeaderState();
    const [scrolled, setScrolled] = useState(false);
    const [top, setTop] = useState(0);
    const adminBarHeightRef = useRef(0);

    useEffect(() => {
        // Measure the actual rendered admin bar height dynamically
        // (doesn't rely on adminBar prop, which may not sync with actual visibility)
        const measureAdminBar = () => {
            const el = document.querySelector<HTMLElement>(".admin-bar");
            if (el && el.offsetHeight > 0) {
                const height = el.getBoundingClientRect().height;
                adminBarHeightRef.current = height;
                setTop(Math.max(0, height - window.scrollY));
            } else {
                adminBarHeightRef.current = 0;
                setTop(0);
            }
        };

        // Measure on mount and watch for changes
        measureAdminBar();

        const observer = new MutationObserver(measureAdminBar);
        observer.observe(document.body, {
            attributes: true,
            attributeFilter: ["class"],
            subtree: true,
        });

        const onScroll = () => {
            const y = window.scrollY;
            setScrolled(y > 10);
            if (adminBarHeightRef.current > 0) {
                setTop(Math.max(0, adminBarHeightRef.current - y));
            }
        };

        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });

        return () => {
            observer.disconnect();
            window.removeEventListener("scroll", onScroll);
        };
    }, []);

    const transparent = hasHero && !scrolled;

    return (
        <header
            style={{ top }}
            className={cn(
                "tone-chrome fixed inset-x-0 z-30 text-white transition-colors duration-300 motion-reduce:transition-none",
                transparent ? "bg-transparent" : "bg-charcoal",
            )}
        >
            {children}
        </header>
    );
}
