import type { Metadata } from "next";

import { Card, PageHeading } from "@/components/MemberZone/Page";
import { getMeUser } from "@/utilities/getMeUser";
import { LogoutButton } from "./LogoutButton";

export const metadata: Metadata = { title: "Ik" };

export default async function IkPage() {
    const { user } = await getMeUser({ nullUserRedirect: "/login" });

    return (
        <>
            <PageHeading title="Ik" />

            <Card title="Account">
                <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-space-24 gap-y-space-8 type-web-small">
                    <dt className="text-text-muted">Naam</dt>
                    <dd className="m-0 text-text-strong">{user.name || "—"}</dd>
                    <dt className="text-text-muted">E-mailadres</dt>
                    <dd className="m-0 break-all text-text-strong">
                        {user.email}
                    </dd>
                </dl>
                <div>
                    <LogoutButton />
                </div>
            </Card>
        </>
    );
}
