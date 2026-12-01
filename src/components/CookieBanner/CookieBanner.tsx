"use client";

import { buttonClasses } from "@/components/ui/Button";
import { useEffect, useSyncExternalStore } from "react";

const parseConsentCookie = (cookie: string): "granted" | "denied" | null => {
    const consentCookie = cookie
        .split("; ")
        .find((row) => row.startsWith("ga_consent="));

    if (!consentCookie) {
        return null;
    }

    const value = consentCookie.split("=")[1];

    if (value === "granted" || value === "denied") {
        return value;
    }

    return null;
};

const consentListeners = new Set<() => void>();

const subscribeToConsent = (listener: () => void) => {
    consentListeners.add(listener);

    return () => {
        consentListeners.delete(listener);
    };
};

const notifyConsentChanged = () => {
    consentListeners.forEach((listener) => listener());
};

export default function CookieBanner() {
    // The server renders without the banner; the client shows it when no choice is stored yet.
    const hasGivenConsent = useSyncExternalStore(
        subscribeToConsent,
        () => parseConsentCookie(document.cookie) !== null,
        () => true,
    );

    const getConsentCookie = (): "granted" | "denied" | null => {
        return parseConsentCookie(document.cookie);
    };

    const updateGoogleConsent = (value: "granted" | "denied") => {
        if (!window.gtag) {
            console.warn(
                "Google Analytics is not loaded, cannot set consent preferences.",
            );

            return;
        }

        const consentState = value === "granted" ? "granted" : "denied";

        window.gtag("consent", "update", {
            analytics_storage: consentState,
            ad_storage: consentState,
            ad_user_data: consentState,
            ad_personalization: consentState,
        });
    };

    const setConsentCookie = (value: "granted" | "denied") => {
        const secureAttribute =
            window.location.protocol === "https:" ? "; Secure" : "";

        document.cookie = `ga_consent=${value}; Path=/; Max-Age=31536000; SameSite=Lax${secureAttribute}`;

        notifyConsentChanged();
    };

    const acceptAll = () => {
        setConsentCookie("granted");
        updateGoogleConsent("granted");
    };

    const rejectAll = () => {
        setConsentCookie("denied");
        updateGoogleConsent("denied");
    };

    useEffect(() => {
        const storedConsent = getConsentCookie();

        if (storedConsent) {
            updateGoogleConsent(storedConsent);
        }
    }, []);

    return (
        <>
            {!hasGivenConsent && (
                // A quiet bar on surface-card: no orange, both choices equal weight.
                <div
                    role="region"
                    aria-label="Cookies"
                    className="tone-card fixed inset-x-0 bottom-0 z-50 border-t border-line py-4"
                >
                    <div className="hp-wrap flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:gap-6">
                        <p className="type-hp-small m-0 text-text-body sm:max-w-xl">
                            Sportlab gebruikt cookies voor analytische en
                            marketing doeleinden.
                        </p>

                        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
                            <button
                                type="button"
                                className={buttonClasses("ink", "md", "w-full sm:w-auto")}
                                onClick={acceptAll}
                            >
                                Accepteren
                            </button>

                            <button
                                type="button"
                                className={buttonClasses("ghostLight", "md", "w-full sm:w-auto")}
                                onClick={rejectAll}
                            >
                                Weigeren
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
