"use client";

import { TURNSTILE_HEADER } from "@/hooks/turnstileHeader";
import {
    eventShortDateLower,
    eventSignupOpenLabel,
} from "@/utilities/eventDisplay";
import type { EventSignupResult } from "@/utilities/eventSignup";
import { getClientSideURL } from "@/utilities/getURL";
import { cn } from "@/utilities/ui";
import { Turnstile } from "next-turnstile";
import type { ReactNode, Ref } from "react";
import { useEffect, useRef, useState } from "react";
import {
    useForm,
    type FieldErrors,
    type UseFormRegister,
} from "react-hook-form";
import { EventButton } from "./EventButton";
import { useEventSignup } from "./EventSignupContext";

type GuestFieldValues = {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
};

const inputClass =
    "type-app-input h-13 w-full rounded-card border border-control-border bg-surface-field px-4 text-text-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:border-line disabled:bg-surface-card disabled:text-text-muted";

const labelClass = "type-body mb-1.5 block font-semibold text-text-strong";

const errorClass = "type-small mt-1 text-text-strong";

function GuestFields({
    register,
    errors,
    disabled = false,
}: {
    register: UseFormRegister<GuestFieldValues>;
    errors: FieldErrors<GuestFieldValues>;
    disabled?: boolean;
}) {
    const label = cn(labelClass, disabled && "text-text-muted");

    return (
        <>
            <div className="flex gap-3">
                <div className="min-w-0 flex-1">
                    <label htmlFor="event-signup-first-name" className={label}>
                        Voornaam
                    </label>
                    <input
                        id="event-signup-first-name"
                        type="text"
                        // oxlint-disable-next-line jsx-a11y/autocomplete-valid -- given-name is a valid HTML autocomplete token; the lint rule misses it
                        autoComplete="given-name"
                        className={inputClass}
                        disabled={disabled}
                        aria-required="true"
                        aria-invalid={errors.firstName ? true : undefined}
                        aria-describedby={
                            errors.firstName
                                ? "event-signup-first-name-error"
                                : undefined
                        }
                        {...register("firstName", {
                            required: "Vul je voornaam in.",
                        })}
                    />
                    {errors.firstName?.message && (
                        <p
                            id="event-signup-first-name-error"
                            role="alert"
                            className={errorClass}
                        >
                            {errors.firstName.message}
                        </p>
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    <label htmlFor="event-signup-last-name" className={label}>
                        Achternaam
                    </label>
                    <input
                        id="event-signup-last-name"
                        type="text"
                        // oxlint-disable-next-line jsx-a11y/autocomplete-valid -- family-name is a valid HTML autocomplete token; the lint rule misses it
                        autoComplete="family-name"
                        className={inputClass}
                        disabled={disabled}
                        aria-required="true"
                        aria-invalid={errors.lastName ? true : undefined}
                        aria-describedby={
                            errors.lastName
                                ? "event-signup-last-name-error"
                                : undefined
                        }
                        {...register("lastName", {
                            required: "Vul je achternaam in.",
                        })}
                    />
                    {errors.lastName?.message && (
                        <p
                            id="event-signup-last-name-error"
                            role="alert"
                            className={errorClass}
                        >
                            {errors.lastName.message}
                        </p>
                    )}
                </div>
            </div>

            <div>
                <label htmlFor="event-signup-email" className={label}>
                    E-mailadres
                </label>
                <input
                    id="event-signup-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    className={inputClass}
                    disabled={disabled}
                    aria-required="true"
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={
                        errors.email ? "event-signup-email-error" : undefined
                    }
                    {...register("email", {
                        required: "Vul je e-mailadres in.",
                        pattern: {
                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                            message: "Vul een geldig e-mailadres in.",
                        },
                    })}
                />
                {errors.email?.message && (
                    <p
                        id="event-signup-email-error"
                        role="alert"
                        className={errorClass}
                    >
                        {errors.email.message}
                    </p>
                )}
            </div>

            <div>
                <label htmlFor="event-signup-phone" className={label}>
                    Telefoonnummer{" "}
                    <span className="font-normal text-text-muted">
                        (optioneel)
                    </span>
                </label>
                <input
                    id="event-signup-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    className={inputClass}
                    disabled={disabled}
                    {...register("phone")}
                />
            </div>
        </>
    );
}

function StatusNote({
    title,
    description,
    tone = "status",
    noteRef,
}: {
    title: string;
    description?: string;
    tone?: "status" | "alert";
    noteRef?: Ref<HTMLDivElement>;
}) {
    return (
        <div
            ref={noteRef}
            tabIndex={-1}
            role={tone}
            className="rounded-card bg-sand px-5 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
            <p className="type-promise text-text-strong">{title}</p>
            {description && (
                <p className="type-body mt-1 text-text-body">{description}</p>
            )}
        </div>
    );
}

function ErrorNote({ message }: { message: string }) {
    return (
        <div
            role="alert"
            className="rounded-card border border-control-border bg-surface-field px-5 py-4"
        >
            <p className="type-promise text-text-strong">{message}</p>
        </div>
    );
}

export function EventSignup({ startsAt }: { startsAt: string }) {
    const { eventId, signupEnabled, status, isLoading, hasError, refetch } =
        useEventSignup();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<GuestFieldValues>({
        defaultValues: {
            firstName: "",
            lastName: "",
            email: "",
            phone: "",
        },
    });

    const [token, setToken] = useState<string | undefined>();
    const [turnstileKey, setTurnstileKey] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [success, setSuccess] = useState<"guest" | "member" | null>(null);
    const noteRef = useRef<HTMLDivElement>(null);

    const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
    const isDev = process.env.NODE_ENV === "development";
    const isDevWithoutKey = isDev && !turnstileSiteKey;
    const effectiveToken =
        token ?? (isDevWithoutKey ? "dev-sandbox" : undefined);

    useEffect(() => {
        if (success && noteRef.current) {
            noteRef.current.focus();
        }
    }, [success]);

    const resetTurnstile = () => {
        setToken(undefined);
        setTurnstileKey((key) => key + 1);
    };

    const handleResult = async (
        response: Response,
        mode: "guest" | "member",
    ) => {
        if (response.status === 409) {
            setSubmitError(null);
            resetTurnstile();
            await refetch();
            return;
        }

        let result: EventSignupResult | null = null;

        try {
            result = (await response.json()) as EventSignupResult;
        } catch {
            result = null;
        }

        if (response.ok && result?.ok) {
            setSubmitError(null);
            setSuccess(mode);
            await refetch();
            return;
        }

        setSubmitError(
            result && !result.ok
                ? result.error
                : "Er ging iets mis bij het versturen. Probeer het opnieuw.",
        );
        resetTurnstile();
    };

    const onGuestSubmit = handleSubmit(async (values) => {
        if (!effectiveToken) return;

        setSubmitError(null);
        setIsSubmitting(true);

        try {
            const response = await fetch(
                `${getClientSideURL()}/api/event-signup/${eventId}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        [TURNSTILE_HEADER]: effectiveToken,
                    },
                    body: JSON.stringify({
                        firstName: values.firstName.trim(),
                        lastName: values.lastName.trim(),
                        email: values.email.trim(),
                        ...(values.phone?.trim()
                            ? { phone: values.phone.trim() }
                            : {}),
                    }),
                },
            );

            await handleResult(response, "guest");
        } catch {
            setSubmitError(
                "Er ging iets mis bij het versturen. Probeer het opnieuw.",
            );
            resetTurnstile();
        } finally {
            setIsSubmitting(false);
        }
    });

    const onMemberSubmit = async () => {
        setSubmitError(null);
        setIsSubmitting(true);

        try {
            const response = await fetch(
                `${getClientSideURL()}/api/event-signup/${eventId}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({}),
                },
            );

            await handleResult(response, "member");
        } catch {
            setSubmitError(
                "Er ging iets mis bij het versturen. Probeer het opnieuw.",
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const onCancelMember = async () => {
        setSubmitError(null);
        setIsSubmitting(true);

        try {
            const response = await fetch(
                `${getClientSideURL()}/api/event-signup/${eventId}`,
                {
                    method: "DELETE",
                    // The API only accepts JSON requests, to block cross-site form posts.
                    headers: { "Content-Type": "application/json" },
                },
            );

            let result: EventSignupResult | null = null;

            try {
                result = (await response.json()) as EventSignupResult;
            } catch {
                result = null;
            }

            if (response.ok && result?.ok) {
                setSuccess(null);
                await refetch();
            } else {
                setSubmitError(
                    result && !result.ok
                        ? result.error
                        : "Afmelden is niet gelukt. Probeer het opnieuw.",
                );
            }
        } catch {
            setSubmitError("Afmelden is niet gelukt. Probeer het opnieuw.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!signupEnabled) return null;

    const cardClass =
        "flex scroll-mt-28 flex-col gap-space-16 rounded-card bg-surface-card p-space-28 max-lg:order-5 lg:scroll-mt-32";

    const heading = (
        <h2 id="event-signup-title" className="type-web-h3 text-text-strong">
            Inschrijven
        </h2>
    );

    const section = (content: ReactNode) => (
        <section
            id="inschrijven"
            aria-labelledby="event-signup-title"
            className={cardClass}
        >
            {heading}
            {content}
        </section>
    );

    const turnstile = isDevWithoutKey ? (
        <div className="flex min-h-16 items-center justify-center overflow-hidden rounded-chip border border-line bg-surface-field">
            <span className="type-caption text-text-muted">
                Cloudflare-controle
            </span>
        </div>
    ) : (
        <div className="flex min-h-16 items-center justify-center overflow-hidden rounded-chip border border-line bg-surface-field">
            <Turnstile
                key={turnstileKey}
                siteKey={turnstileSiteKey}
                theme="light"
                language="nl"
                sandbox={isDev}
                onVerify={setToken}
                onExpire={() => setToken(undefined)}
                onError={() => setToken(undefined)}
            />
        </div>
    );

    const privacyNote = (
        <p className="type-small text-text-muted">
            We gebruiken je gegevens alleen voor dit evenement en wissen ze 90
            dagen na afloop.
        </p>
    );

    if (success === "guest") {
        return section(
            <StatusNote
                noteRef={noteRef}
                title="Gelukt, check je mail."
                description="We hebben een bevestiging gestuurd. Daarin staat ook hoe je je kunt afmelden."
            />,
        );
    }

    if (success === "member") {
        return section(
            <>
                <StatusNote
                    noteRef={noteRef}
                    title="Je staat ingeschreven."
                    description={`Tot ${eventShortDateLower(startsAt)}.`}
                />
                {submitError && <ErrorNote message={submitError} />}
                <EventButton
                    variant="ghost"
                    className="h-12 w-full"
                    onClick={onCancelMember}
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                >
                    Afmelden
                </EventButton>
            </>,
        );
    }

    if (isLoading) {
        return section(
            <form className="flex flex-col gap-space-16" noValidate>
                <fieldset
                    disabled
                    className="m-0 flex min-w-0 flex-col gap-space-16 border-0 p-0"
                >
                    <GuestFields register={register} errors={errors} disabled />
                    <div className="flex min-h-16 items-center justify-center rounded-chip border border-line bg-surface-field">
                        <span className="type-caption text-text-muted">
                            Cloudflare-controle
                        </span>
                    </div>
                    <EventButton variant="cta" className="h-12 w-full" disabled>
                        Beschikbaarheid laden…
                    </EventButton>
                </fieldset>
                {privacyNote}
            </form>,
        );
    }

    if (hasError || !status) {
        return section(
            <>
                <ErrorNote message="Kon de beschikbaarheid niet laden." />
                <EventButton
                    variant="ink"
                    className="h-12 w-full"
                    onClick={() => void refetch()}
                >
                    Probeer opnieuw
                </EventButton>
            </>,
        );
    }

    if (status.state === "disabled") return null;

    if (status.state === "notOpenYet") {
        const title = status.opensAt
            ? `Inschrijven kan vanaf ${eventSignupOpenLabel(status.opensAt)}.`
            : "Inschrijven is nog niet geopend.";

        return section(
            <StatusNote
                title={title}
                description="Kom dan terug om je plek te kiezen."
            />,
        );
    }

    if (status.state === "closed") {
        return section(
            <StatusNote
                title="De inschrijving is gesloten."
                description="Je kunt je niet meer aanmelden voor dit evenement."
            />,
        );
    }

    if (status.state === "full" && !status.member?.isRegistered) {
        const description =
            status.capacity !== null
                ? `Alle ${status.capacity} plekken zijn bezet.`
                : "Alle plekken zijn bezet.";

        return section(
            <>
                <StatusNote
                    title="Dit evenement is vol."
                    description={description}
                />
                {status.member ? (
                    <>
                        <p className="type-web-small text-text-body">
                            Je bent ingelogd als {status.member.firstName}. We
                            gebruiken de gegevens van je account.
                        </p>
                        {submitError && <ErrorNote message={submitError} />}
                        <EventButton
                            variant="cta"
                            className="h-12 w-full"
                            disabled
                        >
                            Vol
                        </EventButton>
                    </>
                ) : (
                    <form className="flex flex-col gap-space-16" noValidate>
                        <fieldset
                            disabled
                            className="m-0 flex min-w-0 flex-col gap-space-16 border-0 p-0"
                        >
                            <GuestFields
                                register={register}
                                errors={errors}
                                disabled
                            />
                            <EventButton
                                variant="cta"
                                className="h-12 w-full"
                                disabled
                            >
                                Vol
                            </EventButton>
                        </fieldset>
                    </form>
                )}
            </>,
        );
    }

    if (status.member?.isRegistered) {
        return section(
            <>
                <StatusNote
                    noteRef={noteRef}
                    title="Je staat ingeschreven."
                    description={`Tot ${eventShortDateLower(startsAt)}.`}
                />
                {submitError && <ErrorNote message={submitError} />}
                <EventButton
                    variant="ghost"
                    className="h-12 w-full"
                    onClick={onCancelMember}
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                >
                    Afmelden
                </EventButton>
            </>,
        );
    }

    if (status.member) {
        return section(
            <>
                <p className="type-web-small text-text-body">
                    Je bent ingelogd als {status.member.firstName}. We gebruiken
                    de gegevens van je account.
                </p>
                {submitError && <ErrorNote message={submitError} />}
                <EventButton
                    variant="cta"
                    className="h-12 w-full"
                    onClick={onMemberSubmit}
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                >
                    Schrijf je in →
                </EventButton>
            </>,
        );
    }

    return section(
        <form
            onSubmit={onGuestSubmit}
            className="flex flex-col gap-space-16"
            noValidate
        >
            <fieldset
                disabled={isSubmitting}
                className="m-0 flex min-w-0 flex-col gap-space-16 border-0 p-0"
            >
                <GuestFields
                    register={register}
                    errors={errors}
                    disabled={isSubmitting}
                />
                {turnstile}
                {submitError && <ErrorNote message={submitError} />}
                <EventButton
                    type="submit"
                    variant="cta"
                    className="h-12 w-full"
                    disabled={isSubmitting || !effectiveToken}
                    aria-busy={isSubmitting}
                >
                    Schrijf je in →
                </EventButton>
            </fieldset>
            {privacyNote}
        </form>,
    );
}
