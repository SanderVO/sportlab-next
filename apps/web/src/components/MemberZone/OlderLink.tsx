"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import React from "react";

import { buttonClasses } from "./styles";

/**
 * "Toon oudere lessen" and the like: sets `param` to the next page in the current URL, keeping
 * the rest of it (such as the week and day), without jumping back to the top.
 */
export function OlderLink({
    param,
    nextPage,
    children,
}: {
    param: string;
    nextPage: number;
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const params = new URLSearchParams(useSearchParams().toString());

    params.set(param, String(nextPage));

    return (
        <Link
            href={`${pathname}?${params.toString()}`}
            scroll={false}
            className={buttonClasses("ghost-light", "w-full md:w-auto")}
        >
            {children}
        </Link>
    );
}
