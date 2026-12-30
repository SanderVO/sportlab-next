import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { BackLink } from "@/components/MemberZone/BackLink";
import { EventDetailHead } from "@/components/MemberZone/events/EventDetailHead";
import { Card } from "@/components/MemberZone/Page";
import { RichText } from "@/components/MemberZone/RichText";
import { getMemberEvent } from "@/memberZone/events";
import { getMemberZoneContext } from "@/memberZone/lessons";
import { EVENTS_PATH } from "@/memberZone/paths";
import { routeId } from "@/memberZone/routeId";
import { getMeUser } from "@/utilities/getMeUser";

type Props = { params: Promise<{ id: string }> };

/** The event of the URL, or a 404. The reads are cached per request. */
const loadEvent = async (id: string) => {
    const { user } = await getMeUser({ nullUserRedirect: "/login" });
    const eventId = routeId(id);
    const event = await getMemberEvent(
        await getMemberZoneContext(),
        user,
        eventId,
    );

    if (!event) notFound();

    return event;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const event = await loadEvent((await params).id);

    return { title: event.title };
}

export default async function EventPage({ params }: Props) {
    const event = await loadEvent((await params).id);
    const t = await getTranslations();

    return (
        <>
            <BackLink href={EVENTS_PATH}>{t("nav.events")}</BackLink>
            <EventDetailHead event={event} />
            {event.content && (
                <Card id="about" title={t("events.detail.about")}>
                    <RichText data={event.content} />
                </Card>
            )}
        </>
    );
}
