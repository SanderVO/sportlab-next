"use client";

import { EventButton } from "@/components/EventDetail/EventButton";
import type { EventSignupResult } from "@/utilities/eventSignup";
import { getClientSideURL } from "@/utilities/getURL";
import { useEffect, useState } from "react";

type CancelLink =
    | { status: "checking" }
    | { status: "invalid" }
    | { status: "ready"; id: number; token: string };

export function CancelForm() {
    const [link, setLink] = useState<CancelLink>({ status: "checking" });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDone, setIsDone] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        const params = new URLSearchParams(
            window.location.hash.replace(/^#/, ""),
        );
        const rawId = params.get("id");
        const token = params.get("token");
        const id = rawId ? Number(rawId) : Number.NaN;

        if (!rawId || !Number.isInteger(id) || id <= 0 || !token) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the URL fragment, which is only available in the browser
            setLink({ status: "invalid" });
            return;
        }

        setLink({ status: "ready", id, token });
    }, []);

    const onCancel = async () => {
        if (link.status !== "ready") return;

        setErrorMessage(null);
        setIsSubmitting(true);

        try {
            const response = await fetch(
                `${getClientSideURL()}/api/event-signup/cancel`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: link.id, token: link.token }),
                },
            );

            let result: EventSignupResult | null = null;

            try {
                result = (await response.json()) as EventSignupResult;
            } catch {
                result = null;
            }

            if (response.ok && result?.ok) {
                setIsDone(true);
            } else {
                setErrorMessage(
                    result && !result.ok
                        ? result.error
                        : "Afmelden is niet gelukt. Probeer het opnieuw.",
                );
            }
        } catch {
            setErrorMessage("Afmelden is niet gelukt. Probeer het opnieuw.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="w-full bg-surface-page text-text-body">
            <div className="mx-auto w-full max-w-web-container px-web-gutter pt-space-24 pb-space-60 lg:pt-space-32 lg:pb-space-80">
                <section className="flex max-w-md flex-col gap-space-16 rounded-card bg-surface-card p-space-28">
                    <h1 className="type-web-h3 text-text-strong">
                        Afmelden voor dit evenement?
                    </h1>

                    {link.status === "checking" && (
                        <p className="type-body text-text-body">
                            Je afmeldlink wordt gecontroleerd…
                        </p>
                    )}

                    {link.status === "invalid" && (
                        <div
                            role="alert"
                            className="rounded-card bg-sand px-5 py-4"
                        >
                            <p className="type-promise text-text-strong">
                                Deze afmeldlink is ongeldig.
                            </p>
                            <p className="type-body mt-1 text-text-body">
                                Gebruik de link uit je bevestigingsmail om je af
                                te melden.
                            </p>
                        </div>
                    )}

                    {link.status === "ready" && isDone && (
                        <div
                            role="status"
                            className="rounded-card bg-sand px-5 py-4"
                        >
                            <p className="type-promise text-text-strong">
                                Je bent afgemeld.
                            </p>
                            <p className="type-body mt-1 text-text-body">
                                Je inschrijving is geannuleerd.
                            </p>
                        </div>
                    )}

                    {link.status === "ready" && !isDone && (
                        <>
                            {errorMessage && (
                                <div
                                    role="alert"
                                    className="rounded-card border border-control-border bg-surface-field px-5 py-4"
                                >
                                    <p className="type-promise text-text-strong">
                                        {errorMessage}
                                    </p>
                                </div>
                            )}
                            <EventButton
                                variant="cta"
                                className="h-12 w-full"
                                onClick={onCancel}
                                disabled={isSubmitting}
                                aria-busy={isSubmitting}
                            >
                                Afmelden
                            </EventButton>
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}
