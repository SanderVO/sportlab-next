import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import React from "react";

import { PASSWORD_PATH } from "@/memberZone/paths";
import type { User } from "@/payload-types";
import { cn } from "@/utilities/ui";
import { Card } from "../Page";
import { focusRing } from "../styles";
import { LanguageChips } from "./LanguageChips";
import { LogoutButton } from "./LogoutButton";

const rowClasses = "box-border flex min-h-16 items-center gap-space-16 py-2.5";

/** One setting (`.app-set`): its name with the value under it. */
function Setting({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <span className="min-w-0 flex-auto">
            <span className="block type-app-row-title text-text-strong">
                {label}
            </span>{" "}
            <span className="block type-app-meta wrap-anywhere text-text-muted">
                {children}
            </span>
        </span>
    );
}

/** AccountSettings: details (only the gym changes those), password, language and logging out. */
export function AccountSettings({
    user,
}: {
    user: Pick<User, "name" | "email">;
}) {
    const t = useTranslations();

    return (
        <>
            <Card id="account" title={t("me.account")}>
                <ul className="m-0 flex list-none flex-col p-0">
                    <li className={cn(rowClasses, "border-t border-line")}>
                        <Setting label={t("me.name")}>
                            {user.name || "—"}
                        </Setting>
                    </li>
                    <li className={cn(rowClasses, "border-t border-line")}>
                        <Setting label={t("common.email")}>
                            {user.email}
                        </Setting>
                    </li>
                    <li className="border-t border-line">
                        <Link
                            href={PASSWORD_PATH}
                            className={cn(
                                rowClasses,
                                "rounded-sm no-underline",
                                focusRing,
                            )}
                        >
                            <Setting label={t("common.password")}>
                                {t("me.passwordChange")}
                            </Setting>
                            <ChevronRight
                                size={18}
                                strokeWidth={1.75}
                                aria-hidden
                                className="flex-none text-text-muted"
                            />
                        </Link>
                    </li>
                </ul>
                <p className="m-0 type-app-meta text-text-muted">
                    {t("me.detailsHint")}
                </p>
            </Card>
            <Card id="language" title={t("common.language")}>
                <p className="m-0 type-app-meta text-text-muted">
                    {t("me.languageHint")}
                </p>
                <LanguageChips />
            </Card>
            <LogoutButton />
        </>
    );
}
