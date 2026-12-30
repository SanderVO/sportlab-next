"use client";

import type { Messages } from "@sportlab/i18n";
import {
    CalendarDays,
    Flag,
    House,
    TrendingUp,
    UserRound,
    type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";

import { EVENTS_PATH } from "@/memberZone/paths";
import { cn } from "@/utilities/ui";
import { buttonClasses, focusRing, tapArea } from "./styles";

type NavItem = { href: string; label: keyof Messages["nav"]; icon: LucideIcon };

/** MemberNav: five items, in this order, the same on web and in the app. */
export const MEMBER_NAV: NavItem[] = [
    { href: "/dashboard", label: "home", icon: House },
    { href: "/dashboard/lessen", label: "lessons", icon: CalendarDays },
    { href: EVENTS_PATH, label: "events", icon: Flag },
    { href: "/dashboard/voortgang", label: "progress", icon: TrendingUp },
    { href: "/dashboard/ik", label: "me", icon: UserRound },
];

const isCurrent = (pathname: string, href: string) =>
    href === "/dashboard"
        ? pathname === href
        : pathname === href || pathname.startsWith(`${href}/`);

/**
 * Web header (`.app-header`): wordmark, nav and one button. Below 768px only the wordmark stays
 * and the five items move to a fixed bottom bar, so web and app match.
 */
export function MemberHeader({
    isNewMember = false,
}: {
    isNewMember?: boolean;
}) {
    const t = useTranslations();
    const pathname = usePathname();
    // One orange action per screen: on Lessen booking happens in the cards, and an event detail
    // page carries its own action, so the header button is ink there. A new member books their
    // first lesson from the Overzicht hero, so there it is ink too.
    const bookVariant =
        isCurrent(pathname, "/dashboard/lessen") ||
        pathname.startsWith(`${EVENTS_PATH}/`) ||
        (isNewMember && pathname === "/dashboard")
            ? "ink"
            : "cta";

    return (
        <>
            <header className="border-b border-line">
                <div className="mx-auto box-border flex max-w-app-container flex-wrap items-center gap-x-space-32 gap-y-space-16 px-app-gutter py-3.5">
                    <Link
                        href="/dashboard"
                        className={cn(
                            "type-wordmark text-[24px] leading-[24px] text-text-strong no-underline",
                            focusRing,
                            tapArea,
                        )}
                    >
                        Sportlab
                    </Link>

                    <nav
                        aria-label={t("common.memberZone")}
                        className="flex flex-auto flex-wrap gap-1 max-md:hidden"
                    >
                        {MEMBER_NAV.map(({ href, label, icon: Icon }) => {
                            const current = isCurrent(pathname, href);

                            return (
                                <Link
                                    key={href}
                                    href={href}
                                    aria-current={current ? "page" : undefined}
                                    className={cn(
                                        "inline-flex h-11 items-center gap-space-8 px-3.5 type-button no-underline",
                                        current
                                            ? "text-text-strong shadow-[inset_0_-2px_0_var(--text-strong)]"
                                            : "rounded-pill text-text-body hover:bg-surface-card hover:text-text-strong",
                                        focusRing,
                                    )}
                                >
                                    <Icon
                                        size={18}
                                        strokeWidth={1.75}
                                        aria-hidden
                                    />
                                    {t(`nav.${label}`)}
                                </Link>
                            );
                        })}
                    </nav>

                    <Link
                        href="/dashboard/lessen#rooster"
                        className={buttonClasses(bookVariant, "max-md:hidden")}
                    >
                        {t("nav.bookLesson")}
                    </Link>
                </div>
            </header>

            <MemberTabBar pathname={pathname} />
        </>
    );
}

/** Website below 768px: fixed bottom bar with the same five items (`.app-tabbar.web`). */
function MemberTabBar({ pathname }: { pathname: string }) {
    const t = useTranslations();

    return (
        <nav
            aria-label={t("common.memberZone")}
            className="fixed inset-x-0 bottom-0 z-10 hidden border-t border-line bg-surface-raised/96 px-space-8 pt-0.5 pb-[calc(8px+env(safe-area-inset-bottom))] max-md:flex"
        >
            {MEMBER_NAV.map(({ href, label, icon: Icon }) => {
                const current = isCurrent(pathname, href);

                return (
                    <Link
                        key={href}
                        href={href}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                            "flex h-13 flex-1 basis-0 flex-col items-center justify-center gap-0.75 type-app-tab no-underline",
                            current ? "text-text-strong" : "text-text-muted",
                            focusRing,
                        )}
                    >
                        <Icon size={24} strokeWidth={1.75} aria-hidden />
                        {t(`nav.${label}`)}
                    </Link>
                );
            })}
        </nav>
    );
}
