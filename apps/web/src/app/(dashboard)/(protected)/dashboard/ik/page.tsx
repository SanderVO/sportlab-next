import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LanguageSwitch } from "@/components/MemberZone/LanguageSwitch";
import { Card, PageHeading } from "@/components/MemberZone/Page";
import { getMeUser } from "@/utilities/getMeUser";
import { LogoutButton } from "./LogoutButton";

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("nav");

    return { title: t("me") };
}

export default async function IkPage() {
    const { user } = await getMeUser({ nullUserRedirect: "/login" });

    const t = await getTranslations();

    return (
        <>
            <PageHeading title={t("nav.me")} />

            <Card title={t("me.account")}>
                <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-space-24 gap-y-space-8 type-web-small">
                    <dt className="text-text-muted">{t("me.name")}</dt>
                    <dd className="m-0 text-text-strong">{user.name || "—"}</dd>
                    <dt className="text-text-muted">{t("common.email")}</dt>
                    <dd className="m-0 break-all text-text-strong">
                        {user.email}
                    </dd>
                </dl>
                <div>
                    <LogoutButton />
                </div>
            </Card>

            <Card title={t("common.language")}>
                <p className="m-0 type-web-small text-text-body">
                    {t("me.languageHint")}
                </p>
                <LanguageSwitch />
            </Card>
        </>
    );
}
