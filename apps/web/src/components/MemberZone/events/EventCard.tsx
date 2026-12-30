import { Check, MapPin } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import React from "react";

import type { MemberEvent } from "@/memberZone/events";
import { memberEventPath } from "@/memberZone/paths";
import { cn } from "@/utilities/ui";
import { MediaFrame } from "../MediaFrame";
import { StatusTag } from "../StatusTag";
import { focusRing, linkClasses } from "../styles";
import { EventActionButton, type EventAction } from "./EventActionButton";

/** The list around the cards on phones: one row that scrolls sideways and snaps. */
export const eventSwipeRow =
    "max-md:-mx-app-gutter max-md:snap-x max-md:snap-mandatory max-md:scroll-px-app-gutter max-md:flex-nowrap max-md:gap-3 max-md:overflow-x-auto max-md:px-app-gutter max-md:pb-1";

/** EventCard: an event with the member's sign-up state, as an `<li>`. */
export function EventCard({ event }: { event: MemberEvent }) {
    const t = useTranslations("events");
    const booking = useTranslations("lessons.booking");
    const format = useFormatter();
    const href = memberEventPath(event.id);
    const start = new Date(event.startsAt);
    const { state } = event;
    const dayAndMonth = (date: string) =>
        format.dateTime(new Date(date), { day: "numeric", month: "long" });

    const details = (
        <Link
            href={href}
            aria-label={t("detailsOf", { title: event.title })}
            className={linkClasses("relative z-10 type-button")}
        >
            {t("details")}
        </Link>
    );
    const actionButton = (
        action: EventAction,
        text: string,
        variant: "ghost-light" | "ink" = "ghost-light",
    ) => (
        <EventActionButton
            action={action}
            eventId={event.id}
            variant={variant}
            label={`${text}: ${event.title}`}
            className="relative z-10"
        >
            {text}
        </EventActionButton>
    );
    const tagged = (tag: React.ReactNode) => (
        <>
            {tag}
            {details}
        </>
    );
    const line = (text: string, sub?: string) => (
        <p className="m-0 min-w-0 flex-[1_1_120px] type-app-meta text-text-body">
            {text}
            {sub && <span className="block text-text-muted">{sub}</span>}
        </p>
    );
    const muted = (text: string) => (
        <p className="m-0 type-app-meta text-text-muted">{text}</p>
    );

    const action = ((): React.ReactNode => {
        switch (state.kind) {
            case "registered":
                return tagged(
                    <StatusTag variant="ink" icon={Check}>
                        {booking("enrolled")}
                    </StatusTag>,
                );
            case "waitlisted":
                return tagged(
                    <StatusTag variant="line">
                        {booking("waitlistTag", {
                            place: event.waitlistPlace ?? 1,
                        })}
                    </StatusTag>,
                );
            case "cancelled":
                return tagged(
                    <StatusTag variant="line">{t("cancelled")}</StatusTag>,
                );
            case "spotOffered":
                return (
                    <>
                        {line(booking("spotForYou"))}
                        {actionButton(
                            "register",
                            booking("confirmSpot"),
                            "ink",
                        )}
                    </>
                );
            case "full":
                return (
                    <>
                        {line(
                            event.waitlistCount > 0
                                ? booking("fullWaiting", {
                                      count: String(event.waitlistCount),
                                  })
                                : booking("full"),
                        )}
                        {actionButton("joinWaitlist", booking("joinWaitlist"))}
                    </>
                );
            case "open":
                return (
                    <>
                        {line(
                            event.capacity !== null && event.freeSpots !== null
                                ? t("spotsFree", {
                                      free: String(event.freeSpots),
                                      total: event.capacity,
                                  })
                                : t("noLimit"),
                            event.signupCloseAt
                                ? t("signupUntil", {
                                      date: dayAndMonth(event.signupCloseAt),
                                  })
                                : undefined,
                        )}
                        {actionButton("register", booking("enroll"))}
                    </>
                );
            case "notOpenYet":
                return tagged(
                    muted(
                        t("signupFrom", { date: dayAndMonth(state.opensAt) }),
                    ),
                );
            case "closed":
                return tagged(muted(t("signupClosed")));
            case "past":
                return tagged(muted(t("past")));
            case "disabled":
                return tagged(null);
        }
    })();

    return (
        <li className="relative flex min-w-0 flex-[1_1_340px] snap-start flex-col overflow-hidden rounded-card bg-surface-card max-md:flex-[0_0_286px]">
            <MediaFrame
                size="event"
                image={event.image}
                wordmark={false}
                sizes="(max-width: 767px) 286px, 564px"
                tag={
                    <StatusTag variant="on-photo">
                        {t(`types.${event.type}`)}
                    </StatusTag>
                }
            >
                <span className="type-app-big-number text-white">
                    {format.dateTime(start, { day: "2-digit" })}
                </span>
                <span className="flex flex-col gap-0.5 pb-0.5">
                    <span className="type-eyebrow text-sand uppercase">
                        {format.dateTime(start, { month: "long" })}
                    </span>
                    <span className="type-button text-white first-letter:uppercase">
                        {format.dateTime(start, { weekday: "short" })} ·{" "}
                        {format.dateTime(start, {
                            hour: "2-digit",
                            minute: "2-digit",
                        })}
                    </span>
                </span>
            </MediaFrame>
            <div className="flex flex-1 flex-col gap-3.5 px-5.5 pt-5 pb-5.5 max-md:gap-3 max-md:px-4 max-md:pt-3.5 max-md:pb-4">
                <h3 className="m-0 type-app-notice-title text-text-strong">
                    <Link
                        href={href}
                        className={cn(
                            "break-words text-text-strong no-underline after:absolute after:inset-0 after:content-['']",
                            focusRing,
                        )}
                    >
                        {event.title}
                    </Link>
                </h3>
                <p className="m-0 flex items-center gap-1.5 type-app-meta text-text-muted">
                    <MapPin
                        size={16}
                        strokeWidth={1.75}
                        aria-hidden
                        className="flex-none"
                    />
                    {event.location ?? t("defaultPlace")}
                </p>
                {event.isRescheduled && state.kind !== "cancelled" && (
                    <StatusTag variant="line" className="self-start">
                        {t("rescheduled")}
                    </StatusTag>
                )}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                    {action}
                </div>
            </div>
        </li>
    );
}
