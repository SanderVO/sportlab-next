import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { BackLink } from "@/components/MemberZone/BackLink";
import { ProgramDetailHead } from "@/components/MemberZone/programs/ProgramDetailHead";
import { getMemberZoneContext } from "@/memberZone/lessons";
import { EVENTS_PATH } from "@/memberZone/paths";
import { getMemberProgram } from "@/memberZone/programs";
import { routeId } from "@/memberZone/routeId";
import { getMeUser } from "@/utilities/getMeUser";

type Props = { params: Promise<{ id: string }> };

/** The program of the URL, or a 404. The reads are cached per request. */
const loadProgram = async (id: string) => {
    const { user } = await getMeUser({ nullUserRedirect: "/login" });
    const programId = routeId(id);
    const program = await getMemberProgram(
        await getMemberZoneContext(),
        user,
        programId,
    );

    if (!program) notFound();

    return program;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const program = await loadProgram((await params).id);

    return { title: program.title };
}

export default async function ProgramPage({ params }: Props) {
    const program = await loadProgram((await params).id);
    const t = await getTranslations("nav");

    return (
        <>
            <BackLink href={EVENTS_PATH}>{t("events")}</BackLink>
            <ProgramDetailHead program={program} />
        </>
    );
}
