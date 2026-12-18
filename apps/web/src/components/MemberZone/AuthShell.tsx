import Link from "next/link";
import React from "react";

import { LOGIN_PHOTO } from "./config";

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
    return (
        <div className="flex min-h-svh flex-wrap max-md:flex-col max-md:flex-nowrap">
            <div className="relative min-h-105 flex-[1_1_560px] overflow-hidden bg-login-glow max-md:h-78 max-md:min-h-0 max-md:flex-none">
                {LOGIN_PHOTO && (
                    // eslint-disable-next-line @next/next/no-img-element -- static brand photo, no CDN resizing needed
                    <img
                        src={LOGIN_PHOTO.src}
                        alt={LOGIN_PHOTO.alt}
                        className="absolute inset-0 size-full object-cover object-[center_30%]"
                    />
                )}
                <div className="absolute inset-0 bg-login-shade" />

                <Link
                    href="/"
                    className="absolute top-12 left-14 font-label text-lg font-extrabold tracking-[0.25em] uppercase leading-5.5 text-text-on-panel no-underline max-md:top-15.5 max-md:left-6 max-md:text-sm max-md:leading-4.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                    Sportlab
                </Link>

                <div className="absolute right-14 bottom-14 left-14 flex flex-col gap-3 max-md:right-6 max-md:bottom-10 max-md:left-6 max-md:gap-2">
                    <p className="m-0 type-eyebrow text-text-on-panel-eyebrow uppercase">
                        One More Reason
                    </p>
                    <p className="m-0 type-login-line text-text-on-panel">
                        To keep going.
                    </p>
                </div>
            </div>

            <div className="flex flex-[1_1_480px] items-center justify-center px-space-24 py-12 max-md:relative max-md:-mt-4 max-md:flex-1 max-md:items-stretch max-md:rounded-t-tv max-md:bg-surface-page max-md:pt-space-28 max-md:pb-8.5">
                <div className="flex w-full max-w-105 flex-col gap-space-28 max-md:max-w-none max-md:gap-space-22">
                    <div className="flex flex-col gap-3">
                        <p className="m-0 type-eyebrow text-text-eyebrow uppercase max-md:hidden">
                            Ledenomgeving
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
            </div>
        </div>
    );
}
