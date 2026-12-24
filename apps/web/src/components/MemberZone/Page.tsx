import { useTranslations } from "next-intl";
import React from "react";

/** Page heading block: optional eyebrow, `app-h1`, optional muted line. */
export function PageHeading({
    eyebrow,
    title,
    intro,
}: {
    eyebrow?: string;
    title: string;
    intro?: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-3 max-md:gap-space-8">
            {eyebrow && (
                <p className="m-0 type-eyebrow text-text-eyebrow uppercase">
                    {eyebrow}
                </p>
            )}
            <h1 className="m-0 type-app-h1 text-text-strong">{title}</h1>
            {intro && (
                <p className="m-0 type-web-small text-text-muted">{intro}</p>
            )}
        </div>
    );
}

/** `surface-card` card with an `app-h2` title. */
export function Card({
    title,
    children,
}: {
    title?: string;
    children: React.ReactNode;
}) {
    return (
        <section className="flex flex-col gap-space-16 rounded-card bg-surface-card p-space-28 max-md:p-space-22">
            {title && (
                <h2 className="m-0 type-app-h2 text-text-strong">{title}</h2>
            )}
            {children}
        </section>
    );
}

/** Placeholder for a section that isn't built yet. */
export function ComingSoon({ children }: { children: React.ReactNode }) {
    const t = useTranslations("common");

    return (
        <Card title={t("comingSoon")}>
            <p className="m-0 type-web-small text-text-body">{children}</p>
        </Card>
    );
}
