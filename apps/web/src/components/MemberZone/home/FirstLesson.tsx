import Link from "next/link";
import { useTranslations } from "next-intl";

import OptimizedImage from "@/images/OptimizedImage";
import { START_PHOTO } from "../config";
import { buttonClasses } from "../styles";

/** The hero for a new member (`.app-hero`): the first step, with the one orange action. */
export function FirstLessonHero() {
    const t = useTranslations("home.start");

    return (
        <section
            aria-labelledby="first-lesson-title"
            className="relative flex h-full min-h-95 overflow-hidden rounded-card bg-dark-glow max-md:min-h-105 dark-theme:border dark-theme:border-line-panel"
        >
            {START_PHOTO && (
                <>
                    <OptimizedImage
                        src={START_PHOTO}
                        alt=""
                        fill
                        fit="cover"
                        loading="eager"
                        sizes="(max-width: 767px) 100vw, 760px"
                        className="object-cover object-[center_35%]"
                    />
                    <div
                        aria-hidden
                        className="absolute inset-0 bg-hero-shade"
                    />
                </>
            )}
            <div className="relative box-border flex max-w-130 flex-col justify-end gap-5 p-9 max-md:w-full max-md:gap-3.5 max-md:p-6">
                <p className="m-0 type-eyebrow text-text-on-panel-eyebrow uppercase">
                    {t("eyebrow")}
                </p>
                <h2
                    id="first-lesson-title"
                    className="m-0 type-app-media-title text-white"
                >
                    {t("title")}
                </h2>
                <p className="m-0 type-web-small text-text-on-panel-muted">
                    {t("text")}
                </p>
                <Link
                    href="/dashboard/lessen#rooster"
                    className={buttonClasses(
                        "cta",
                        "h-12 self-start max-md:h-13 max-md:w-full",
                    )}
                >
                    {t("button")}
                </Link>
            </div>
        </section>
    );
}

/** "Zo begin je": the same three steps as in the welcome email. */
export function FirstSteps() {
    const t = useTranslations("home.start");
    const steps = [
        { title: t("step1"), text: t("step1Text") },
        { title: t("step2"), text: t("step2Text") },
        { title: t("step3"), text: t("step3Text") },
    ];

    return (
        <section
            aria-labelledby="first-steps-title"
            className="flex h-full flex-col gap-4.5 rounded-card bg-surface-card p-space-28 max-md:gap-3.5 max-md:p-space-22"
        >
            <div className="flex flex-col gap-2">
                <p className="m-0 type-eyebrow text-text-eyebrow uppercase">
                    {t("stepsEyebrow")}
                </p>
                <h2
                    id="first-steps-title"
                    className="m-0 type-app-h2-l text-text-strong"
                >
                    {t("stepsTitle")}
                </h2>
            </div>
            <ol className="m-0 flex list-none flex-col p-0">
                {steps.map(({ title, text }, index) => (
                    <li
                        key={title}
                        className="flex gap-4 border-t border-line py-3.5 max-md:gap-3.5 max-md:py-3"
                    >
                        <span
                            aria-hidden
                            className="w-9 flex-none type-app-thumb-date text-text-strong"
                        >
                            {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="flex min-w-0 flex-col">
                            <span className="type-promise text-text-strong">
                                {title}
                            </span>
                            <span className="type-app-meta text-text-muted">
                                {text}
                            </span>
                        </span>
                    </li>
                ))}
            </ol>
        </section>
    );
}
