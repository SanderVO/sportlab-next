"use client";

import type { Header } from "@/payload-types";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hrefForLink } from "./hrefForLink";

type NavItem = NonNullable<Header["navItems"]>[number];

/** A header or menu link from Payload; marks the current page with aria-current. */
export function NavLink({
    link,
    className,
    children,
    onClick,
}: {
    link: NavItem["link"];
    className?: string;
    children?: React.ReactNode;
    onClick?: () => void;
}) {
    const pathname = usePathname();
    const href = hrefForLink(link);

    if (!href) return null;

    return (
        <Link
            href={href}
            className={className}
            aria-current={href === pathname ? "page" : undefined}
            onClick={onClick}
            {...(link?.newTab
                ? { rel: "noopener noreferrer", target: "_blank" }
                : {})}
        >
            {children ?? link?.label}
        </Link>
    );
}
