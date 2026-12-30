"use client";

import { useFormatter, useTranslations } from "next-intl";

import { cancelEventRegistration } from "@/actions/EventRegistrationActions";
import { CancelButton, type CancelQuestion } from "../CancelButton";

/** "Afmelden" for an event: possible until it starts, and no credit is involved. */
export function CancelEventButton({
    eventId,
    title,
    startsAt,
    className,
}: {
    eventId: number;
    title: string;
    startsAt: string;
    className?: string;
}) {
    const t = useTranslations("events.cancel");
    const format = useFormatter();
    const start = new Date(startsAt);

    const question = (now: Date): CancelQuestion =>
        now >= start
            ? { title: t("started"), canCancel: false }
            : {
                  title: t("title"),
                  text: t("event", {
                      title,
                      date: format.dateTime(start, {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                      }),
                      time: format.dateTime(start, {
                          hour: "2-digit",
                          minute: "2-digit",
                      }),
                  }),
                  canCancel: true,
              };

    return (
        <CancelButton
            action={() => cancelEventRegistration(eventId)}
            question={question}
            className={className}
        />
    );
}
