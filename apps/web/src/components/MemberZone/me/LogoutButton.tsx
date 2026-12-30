"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { postAuth } from "@/components/MemberZone/authApi";
import { FormError } from "@/components/MemberZone/Fields";
import { buttonClasses } from "@/components/MemberZone/styles";

export function LogoutButton() {
    const t = useTranslations("me");
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);

    const handleLogout = async () => {
        setLoading(true);
        setFailed(false);

        const result = await postAuth("logout");

        // If the cookie wasn't cleared, /login would bounce straight back here: say so instead.
        if (!result.ok) {
            setLoading(false);
            setFailed(true);
            return;
        }

        router.push("/login");
        router.refresh();
    };

    return (
        <div className="flex flex-col items-start gap-space-8">
            <button
                type="button"
                onClick={handleLogout}
                disabled={loading}
                className={buttonClasses("ghost-light")}
            >
                {loading ? t("loggingOut") : t("logout")}
            </button>
            {failed && <FormError>{t("logoutFailed")}</FormError>}
        </div>
    );
}
