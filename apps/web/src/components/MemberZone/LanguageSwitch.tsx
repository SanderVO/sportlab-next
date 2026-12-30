"use client";

import {
    isLanguage,
    LANGUAGE_NAMES,
    LANGUAGES,
    languageOfLocale,
} from "@sportlab/i18n";
import { useLocale, useTranslations } from "next-intl";
import { useOptimistic } from "react";

import { changeLanguage } from "@/actions/LanguageActions";
import { cn } from "@/utilities/ui";
import { focusRing } from "./styles";

/**
 * The website's language switch (SiteChrome, `.hp-lang`) for the member zone: a segmented pill.
 * Buttons instead of links, because the language is a setting here and not part of the URL.
 * The filled pill slides to the chosen language on click, before the server has answered.
 * On the login photo it has its own ink ground, so its contrast doesn't depend on the photo.
 */
export function LanguageSwitch({
    onPhoto = false,
    className,
}: {
    onPhoto?: boolean;
    className?: string;
}) {
    const t = useTranslations("common");
    const [current, setCurrent] = useOptimistic(languageOfLocale(useLocale()));

    const handleChange = async (formData: FormData) => {
        const language = formData.get("language");

        if (isLanguage(language)) setCurrent(language);

        await changeLanguage(formData);
    };

    return (
        <form
            action={handleChange}
            className={cn(
                "inline-flex self-start rounded-pill border p-0.5",
                onPhoto
                    ? "border-text-on-panel-muted bg-ink"
                    : "border-control-border",
                className,
            )}
        >
            {/* Its own box, so the pill is placed against it and not the (absolute) form. */}
            <div
                role="group"
                aria-label={t("language")}
                className="relative flex"
            >
                <span
                    aria-hidden
                    className={cn(
                        "absolute inset-y-0 left-0 w-13 rounded-pill transition-transform duration-200 ease-out motion-reduce:transition-none",
                        onPhoto ? "bg-sand" : "bg-surface-inverse",
                        current === LANGUAGES[1] && "translate-x-full",
                    )}
                />
                {LANGUAGES.map((language) => {
                    const selected = language === current;

                    return (
                        <button
                            key={language}
                            type="submit"
                            name="language"
                            value={language}
                            lang={language}
                            aria-label={LANGUAGE_NAMES[language]}
                            aria-pressed={selected}
                            className={cn(
                                "relative inline-flex h-11 w-13 cursor-pointer items-center justify-center rounded-pill border-0 bg-transparent p-0 type-web-meta uppercase transition-colors duration-200 ease-out motion-reduce:transition-none",
                                onPhoto
                                    ? selected
                                        ? "text-ink"
                                        : "text-text-on-panel"
                                    : selected
                                      ? "text-on-inverse"
                                      : "text-text-strong",
                                focusRing,
                                onPhoto && "focus-visible:outline-white",
                            )}
                        >
                            {language}
                        </button>
                    );
                })}
            </div>
        </form>
    );
}
