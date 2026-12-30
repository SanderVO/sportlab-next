import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import React from "react";

import { LOGIN_PHOTO } from "./config";
import { LanguageSwitch } from "./LanguageSwitch";

/**
 * How wide the photo is drawn, so the browser picks the right size from the CDN. From 1040px (560 +
 * 480) the panel is half the screen plus 40px. The photo fills the full height there and is 1.09
 * times as wide as it is high, so on tall screens the height decides.
 */
const PHOTO_SIZES = "(min-width: 1040px) max(50vw + 40px, 109vh), 100vw";

/**
 * The design system's Login layout (`.app-login`), shared by every signed-out screen:
 * a photo panel with the kapstok once ("ONE MORE REASON" + "TO KEEP GOING.") and the form.
 * Two halves that wrap on narrow screens; below 768px the photo is a 312px header and the
 * form a sheet that overlaps it by 16px.
 */
export function AuthShell({
    title,
    intro,
    children,
}: {
    title: string;
    intro?: React.ReactNode;
    children: React.ReactNode;
}) {
    const t = useTranslations();

    return (
        <div className="flex min-h-svh flex-wrap max-md:flex-col max-md:flex-nowrap">
            <div className="relative min-h-105 flex-[1_1_560px] overflow-hidden bg-dark-glow max-md:h-78 max-md:min-h-0 max-md:flex-none">
                {LOGIN_PHOTO && (
                    <Image
                        src={LOGIN_PHOTO}
                        alt={t("auth.photoAlt")}
                        fill
                        preload
                        sizes={PHOTO_SIZES}
                        className="object-cover object-[center_30%]"
                    />
                )}
                <div className="absolute inset-0 bg-login-shade" />

                <Link
                    href="/"
                    className="absolute top-12 left-14 type-wordmark text-[28px] leading-[28px] text-text-on-panel no-underline max-md:top-space-24 max-md:left-6 max-md:text-[22px] max-md:leading-[22px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                    Sportlab
                </Link>

                <LanguageSwitch
                    onPhoto
                    className="absolute top-9.5 right-14 max-md:top-2.75 max-md:right-6"
                />

                <div className="absolute right-14 bottom-14 left-14 flex flex-col gap-3 max-md:right-6 max-md:bottom-10 max-md:left-6 max-md:gap-2">
                    <p className="m-0 type-eyebrow text-text-on-panel-muted uppercase">
                        One More Reason
                    </p>
                    <p className="m-0 type-login-line text-text-on-panel">
                        To keep going.
                    </p>
                </div>
            </div>

            <main className="flex flex-[1_1_480px] items-center justify-center px-space-24 py-12 max-md:relative max-md:-mt-4 max-md:flex-1 max-md:items-stretch max-md:rounded-t-tv max-md:bg-surface-page max-md:pt-space-28 max-md:pb-8.5">
                <div className="flex w-full max-w-105 flex-col gap-space-28 max-md:max-w-none max-md:gap-space-22">
                    <div className="flex flex-col gap-3">
                        <p className="m-0 type-eyebrow text-text-eyebrow uppercase max-md:hidden">
                            {t("common.memberZone")}
                        </p>
                        <h1 className="m-0 type-app-h1 text-text-strong">
                            {title}
                        </h1>
                        {intro && (
                            <p className="m-0 type-web-small text-text-muted">
                                {intro}
                            </p>
                        )}
                    </div>

                    {children}
                </div>
            </main>
        </div>
    );
}
