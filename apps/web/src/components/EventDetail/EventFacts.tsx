"use client";

import { cn } from "@/utilities/ui";
import { EventButtonLink } from "./EventButton";
import { useEventSignup } from "./EventSignupContext";

export type EventFact = {
    label: string;
    value: string;
    /** A second, lighter line under the value. */
    detail?: string;
};

export function EventFacts({ facts }: { facts: EventFact[] }) {
    const { status, isLoading, signupEnabled } = useEventSignup();

    const showSpots =
        signupEnabled &&
        status !== null &&
        status.state !== "disabled" &&
        status.capacity !== null &&
        status.spotsLeft !== null;

    const spotsLabel =
        status?.state === "full" || status?.spotsLeft === 0
            ? "Vol"
            : `Nog ${status?.spotsLeft} van ${status?.capacity}`;

    const rows: EventFact[] = showSpots
        ? [...facts, { label: "Plekken", value: spotsLabel }]
        : facts;

    const showSignupLink =
        signupEnabled &&
        (isLoading || status?.state === "open" || status?.state === "full");

    return (
        <div
            className={cn(
                "max-lg:order-3 rounded-card bg-surface-card px-space-28 py-space-16",
                showSignupLink ? "max-lg:pb-space-28" : "max-lg:pb-space-16",
            )}
        >
            <dl className="m-0">
                {rows.map((row) => (
                    <div
                        key={row.label}
                        className="flex gap-space-16 border-b border-line py-3 last:border-b-0"
                    >
                        <dt className="type-web-small w-21 shrink-0 text-text-muted">
                            {row.label}
                        </dt>
                        <dd className="type-web-small m-0 min-w-0 font-semibold text-text-strong">
                            {row.value}
                            {row.detail && (
                                <span className="block font-normal text-text-body">
                                    {row.detail}
                                </span>
                            )}
                        </dd>
                    </div>
                ))}
            </dl>
            {showSignupLink && (
                <EventButtonLink
                    href="#inschrijven"
                    variant="ink"
                    className="mt-3 flex w-full lg:hidden"
                >
                    Naar inschrijven
                </EventButtonLink>
            )}
        </div>
    );
}
