"use client";

import { Header } from "@/payload-types";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { buttonClasses } from "../ui/Button";
import { useHeaderState } from "./HeaderContext";
import { NavLink } from "./NavLink";

interface Props {
    navItems: Header["navItems"];
    /** The orange CTA at the bottom of the sheet (the header's WhatsApp button). */
    cta?: React.ReactNode;
    /** The organisation's phone number, shown at the bottom. */
    telephone?: string | null;
}

const MenuIcon = () => (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path
            d="M2.5 5h13M2.5 9h13M2.5 13h13"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
        />
    </svg>
);

const CloseIcon = () => (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path
            d="M3.5 3.5l9 9M12.5 3.5l-9 9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
        />
    </svg>
);

/**
 * SiteChrome's phone menu (`.hp-mnav`): a ghost "Menu" button below lg that
 * opens a full-screen modal sheet on surface-page. Focus moves to "Sluiten"
 * when it opens and back to "Menu" when it closes; Escape closes it and the
 * page behind doesn't scroll.
 */
const HamburgerMenuContent = ({ navItems, cta, telephone }: Props) => {
    const [isOpen, setIsOpen] = useState(false);
    const { setMobileMenuOpen } = useHeaderState();
    const sheetId = useId();
    const openButtonRef = useRef<HTMLButtonElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const wasOpen = useRef(false);

    useEffect(() => {
        setMobileMenuOpen(isOpen);
        return () => setMobileMenuOpen(false);
    }, [isOpen, setMobileMenuOpen]);

    useEffect(() => {
        if (!isOpen) {
            if (wasOpen.current) openButtonRef.current?.focus();
            wasOpen.current = false;
            return;
        }

        wasOpen.current = true;
        closeButtonRef.current?.focus();

        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setIsOpen(false);
        };
        // The sheet is never shown on wide screens.
        const wide = window.matchMedia("(min-width: 1024px)");
        const onWide = () => wide.matches && setIsOpen(false);

        document.addEventListener("keydown", onKeyDown);
        wide.addEventListener("change", onWide);

        return () => {
            document.body.style.overflow = originalOverflow;
            document.removeEventListener("keydown", onKeyDown);
            wide.removeEventListener("change", onWide);
        };
    }, [isOpen]);

    const close = () => setIsOpen(false);

    const sheet = (
        <div
            id={sheetId}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="tone-page fixed inset-0 z-100 flex flex-col overflow-y-auto overscroll-contain px-(--web-gutter) pb-[calc(24px+env(safe-area-inset-bottom,0px))] motion-safe:animate-[hp-mnav-in_.2s_ease-out] lg:hidden"
        >
            <div className="flex h-[88px] flex-none items-center justify-between">
                <span className="type-hp-wordmark text-ink" aria-hidden="true">
                    SPORTLAB
                </span>

                <button
                    ref={closeButtonRef}
                    type="button"
                    className={buttonClasses("ghostLight")}
                    onClick={close}
                >
                    <CloseIcon />
                    Sluiten
                </button>
            </div>

            <nav
                aria-label="Hoofdmenu"
                className="mt-2 flex flex-col border-t border-line"
            >
                {navItems?.map(({ link }, index: number) => (
                    <NavLink
                        key={index}
                        link={link}
                        onClick={close}
                        className="type-hp-menu-link flex items-center justify-between gap-4 border-b border-line py-4 text-text-strong no-underline aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                    >
                        {link?.label}
                        <span aria-hidden="true" className="text-xl font-normal">
                            →
                        </span>
                    </NavLink>
                ))}
            </nav>

            {cta && (
                <div className="mt-auto flex flex-col gap-2.5 pt-8 *:justify-center">
                    {cta}
                </div>
            )}

            {telephone && (
                <div className="mt-6 flex items-center justify-between gap-4 border-t border-line pt-5">
                    <a
                        href={`tel:${telephone.replace(/[\s\-.()]/g, "")}`}
                        className={buttonClasses("link")}
                    >
                        {telephone}
                    </a>
                </div>
            )}
        </div>
    );

    return (
        <>
            <button
                ref={openButtonRef}
                type="button"
                className={buttonClasses("ghostDark", "md", "lg:hidden")}
                aria-expanded={isOpen}
                aria-controls={sheetId}
                onClick={() => setIsOpen(true)}
            >
                <MenuIcon />
                Menu
            </button>

            {isOpen && createPortal(sheet, document.body)}
        </>
    );
};

export default function HamburgerMenu(props: Props) {
    const pathname = usePathname();

    // A new page closes the menu.
    return <HamburgerMenuContent key={"hamburger-" + pathname} {...props} />;
}
