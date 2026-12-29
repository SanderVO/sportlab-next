import type { Metadata } from "next";
import { CancelForm } from "./CancelForm";

export const metadata: Metadata = {
    title: "Afmelden | Sportlab Groningen",
    robots: {
        index: false,
        follow: false,
    },
};

// The site layout reads globals, and the production build has no database.
export const dynamic = "force-dynamic";

export default function EventCancelPage() {
    return <CancelForm />;
}
