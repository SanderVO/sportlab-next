import { notFound } from "next/navigation";

import { getMeUser } from "@/utilities/getMeUser";

/** Not found already here, so the tab gets the title of not-found.tsx. */
export const generateMetadata = () => notFound();

/** Any other URL under /dashboard: the member zone's own 404 instead of the website's. */
export default async function UnknownMemberPage() {
    await getMeUser({ nullUserRedirect: "/login" });

    notFound();
}
