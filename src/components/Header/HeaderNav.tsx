"use client";

import type { Header } from "@/payload-types";
import { DropdownMenu } from "./DropdownMenu";
import { NavLink } from "./NavLink";

/** The header nav (`.hp-nav`): Poppins 600 15px, a 2px underline on hover and on the current page. */
export const navLinkClass =
    "type-hp-nav border-b-2 border-transparent py-2.5 text-white no-underline transition-colors hover:border-white aria-[current=page]:border-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

export function HeaderNav({ navItems }: { navItems: Header["navItems"] }) {
    const visibleItems = navItems?.filter(
        ({ initiallyVisible }) =>
            initiallyVisible || initiallyVisible === undefined,
    );
    const hiddenItems = navItems?.filter(
        ({ initiallyVisible }) => initiallyVisible === false,
    );

    return (
        <nav aria-label="Hoofdmenu" className="hidden items-center gap-7 lg:flex">
            {visibleItems?.map(({ link }, index: number) => (
                <NavLink key={index} link={link} className={navLinkClass} />
            ))}

            <DropdownMenu
                hiddenItems={hiddenItems || []}
                linkClassName={navLinkClass}
            />
        </nav>
    );
}
