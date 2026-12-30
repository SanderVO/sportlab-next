"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { usePathname, useSearchParams } from "next/navigation";

import { buttonClasses } from "../styles";

/**
 * "Toon oudere lessen": adds `gevolgd=<nextPage>` to the current URL, keeping the week and day
 * the member was looking at, without jumping back to the top.
 */
export function FollowedOlderLink({ nextPage }: { nextPage: number }) {
    const t = useTranslations("lessons.followed");
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const params = new URLSearchParams(searchParams.toString());

    params.set("gevolgd", String(nextPage));

    const query = params.toString();
    const href = query ? `${pathname}?${query}` : pathname;

    return (
        <Link
            href={href}
            scroll={false}
            className={buttonClasses("ghost-light", "w-full md:w-auto")}
        >
            {t("older")}
        </Link>
    );
}
