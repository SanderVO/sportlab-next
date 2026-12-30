"use client";

import {
    isLanguage,
    LANGUAGE_NAMES,
    LANGUAGES,
    languageOfLocale,
} from "@sportlab/i18n";
import { useLocale, useTranslations } from "next-intl";
import { startTransition, useOptimistic } from "react";

import { changeLanguage } from "@/actions/LanguageActions";
import { ChipGroup } from "../ChipGroup";

const OPTIONS = LANGUAGES.map((language) => ({
    value: language,
    label: LANGUAGE_NAMES[language],
    lang: language,
}));

/** The language of the member zone and the emails. The chip changes before the server answers. */
export function LanguageChips() {
    const t = useTranslations("common");
    const [current, setCurrent] = useOptimistic(languageOfLocale(useLocale()));

    const handleChange = (language: string) => {
        if (!isLanguage(language) || language === current) return;

        startTransition(async () => {
            setCurrent(language);

            const formData = new FormData();
            formData.set("language", language);
            await changeLanguage(formData);
        });
    };

    return (
        <ChipGroup
            ariaLabel={t("language")}
            options={OPTIONS}
            value={current}
            onChange={handleChange}
        />
    );
}
