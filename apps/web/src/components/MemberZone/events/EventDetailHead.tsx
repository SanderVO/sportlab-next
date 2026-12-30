import { Check } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import React from "react";

import { daysBetween } from "@/memberZone/calendar";
import type { MemberEventDetail } from "@/memberZone/events";
import { ActionLine, DetailHead } from "../DetailHead";
import { FactList } from "../FactList";
import { SandNotice } from "../SandNotice";
import { StatusTag } from "../StatusTag";
import { CancelEventButton } from "./CancelEventButton";
import { EventActionButton } from "./EventActionButton";

/** What this member can do with the event, or null when it has no sign-up. */
function EventAction({ event }: { event: MemberEventDetail }) {
    const t = useTranslations("events.detail");
    const booking = useTranslations("lessons.booking");
    const format = useFormatter();
    const { id, state } = event;

    switch (state.kind) {
        case "open":
            return (
                <>
                    <EventActionButton
                        action="register"
                        eventId={id}
                        variant="cta"
                    >
                        {booking("enroll")}
                    </EventActionButton>
                    <ActionLine>{t("noCredit")}</ActionLine>
                </>
            );
        case "registered":
            return (
                <>
                    <StatusTag
                        variant="ink"
                        icon={Check}
                        className="self-start"
                    >
                        {booking("enrolled")}
                    </StatusTag>
                    <ActionLine>{t("cancelUntil")}</ActionLine>
                    <CancelEventButton
                        eventId={id}
                        title={event.title}
                        startsAt={event.startsAt}
                        className="h-12"
                    />
                </>
            );
        case "full":
            return (
                <>
                    <EventActionButton
                        action="joinWaitlist"
                        eventId={id}
                        variant="cta"
                    >
                        {booking("joinWaitlist")}
                    </EventActionButton>
                    <ActionLine>
                        {event.waitlistCount > 0
                            ? t("fullWaiting", {
                                  count: String(event.waitlistCount),
                              })
                            : t("fullNoWaiting")}
                    </ActionLine>
                </>
            );
        case "waitlisted":
            return (
                <>
                    <StatusTag variant="line" className="self-start">
                        {booking("waitlistTag", {
                            place: event.waitlistPlace ?? 1,
                        })}
                    </StatusTag>
                    <ActionLine>{t("waiting")}</ActionLine>
                    <EventActionButton
                        action="leaveWaitlist"
                        eventId={id}
                        variant="ghost-light"
                    >
                        {booking("leaveWaitlist")}
                    </EventActionButton>
                </>
            );
        case "spotOffered":
            return (
                <>
                    <EventActionButton
                        action="register"
                        eventId={id}
                        variant="cta"
                    >
                        {booking("confirmSpot")}
                    </EventActionButton>
                    <EventActionButton
                        action="leaveWaitlist"
                        eventId={id}
                        variant="ghost-light"
                    >
                        {booking("leaveSpot")}
                    </EventActionButton>
                    <ActionLine>{t("reserved")}</ActionLine>
                </>
            );
        case "notOpenYet": {
            const opensAt = new Date(state.opensAt);

            return (
                <ActionLine>
                    {t("signupFrom", {
                        date: format.dateTime(opensAt, {
                            day: "numeric",
                            month: "long",
                        }),
                        time: format.dateTime(opensAt, {
                            hour: "2-digit",
                            minute: "2-digit",
                        }),
                    })}
                </ActionLine>
            );
        }
        case "closed":
            return <ActionLine>{t("signupClosed")}</ActionLine>;
        case "past":
            return <ActionLine>{t("past")}</ActionLine>;
        case "cancelled":
            return <SandNotice title={t("cancelledTitle")} />;
        case "disabled":
            return null;
    }
}

/** DetailHead for an event: photo with the title, the facts and the one action that fits. */
export function EventDetailHead({ event }: { event: MemberEventDetail }) {
    const t = useTranslations("events");
    const format = useFormatter();
    const { state } = event;
    const start = new Date(event.startsAt);
    const time = (date: Date) =>
        format.dateTime(date, { hour: "2-digit", minute: "2-digit" });
    const fullDate = (date: Date) =>
        format.dateTime(date, {
            weekday: "long",
            day: "numeric",
            month: "long",
        });

    const end = event.endsAt ? new Date(event.endsAt) : null;
    const endValue =
        end &&
        (daysBetween(start, end) === 0
            ? time(end)
            : `${fullDate(end)} · ${time(end)}`);
    const isAhead = state.kind !== "past" && state.kind !== "cancelled";
    const canStillSignUp =
        state.kind === "open" ||
        state.kind === "full" ||
        state.kind === "waitlisted" ||
        state.kind === "spotOffered";
    const isMoved = event.isRescheduled && isAhead;
    const previousStart = event.previousStartsAt
        ? new Date(event.previousStartsAt)
        : null;
    const hasAction = isMoved || state.kind !== "disabled";

    return (
        <DetailHead
            image={event.image}
            wordmark={false}
            tag={t(`types.${event.type}`)}
            eyebrow={`${fullDate(start)} · ${time(start)}`}
            title={event.title}
            action={
                hasAction && (
                    <>
                        {isMoved && (
                            <SandNotice
                                title={t("detail.movedTitle", {
                                    date: fullDate(start),
                                })}
                            >
                                {previousStart &&
                                    t("detail.movedFrom", {
                                        date: fullDate(previousStart),
                                        time: time(previousStart),
                                    })}
                            </SandNotice>
                        )}
                        <EventAction event={event} />
                    </>
                )
            }
        >
            {event.description && (
                <p className="m-0 break-words whitespace-pre-line type-web-small text-text-body">
                    {event.description}
                </p>
            )}
            <FactList
                items={[
                    {
                        term: t("detail.place"),
                        value: (
                            <>
                                {event.place.name}
                                {event.place.address && (
                                    <span className="block font-normal text-text-body">
                                        {event.place.address}
                                    </span>
                                )}
                            </>
                        ),
                    },
                    { term: t("detail.end"), value: endValue },
                    {
                        term: t("detail.spots"),
                        value:
                            isAhead &&
                            event.capacity !== null &&
                            event.freeSpots !== null
                                ? t("detail.spotsFree", {
                                      free: String(event.freeSpots),
                                      total: String(event.capacity),
                                  })
                                : undefined,
                    },
                    {
                        term: t("detail.signupUntil"),
                        value:
                            canStillSignUp && event.signupCloseAt
                                ? format.dateTime(
                                      new Date(event.signupCloseAt),
                                      { day: "numeric", month: "long" },
                                  )
                                : undefined,
                    },
                ]}
            />
        </DetailHead>
    );
}
