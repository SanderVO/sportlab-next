import React from "react";

import { MemberHeader } from "@/components/MemberZone/MemberNav";
import { isNewMember } from "@/memberZone/enrollments";
import { getMemberZoneContext } from "@/memberZone/lessons";
import { getMeUser } from "@/utilities/getMeUser";

export default async function ProtectedLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { user } = await getMeUser({ nullUserRedirect: "/login" });
    const isNew = await isNewMember(await getMemberZoneContext(), user);

    return (
        <div className="min-h-svh">
            <MemberHeader isNewMember={isNew} />

            {/* `.app-main`; on phones extra bottom room for the fixed tab bar. */}
            <main className="mx-auto box-border flex max-w-app-container flex-col gap-space-32 px-app-gutter pt-10 pb-space-80 max-md:gap-space-28 max-md:pt-5 max-md:pb-33">
                {children}
            </main>
        </div>
    );
}
