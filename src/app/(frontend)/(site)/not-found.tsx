import { buttonClasses } from "@/components/ui/Button";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
    title: "Pagina niet gevonden | Sportlab Groningen",
};

/** One message, one sentence and one button: the closing call to action as a Zwart panel ("Sportlab page blocks"). */
export default function NotFound() {
    return (
        <div className="tone-page px-space-8 py-space-60 md:px-space-16 md:py-space-80">
            <div className="tone-dark mx-auto box-border max-w-[calc(var(--web-container)+2*var(--space-60))] rounded-card px-(--web-gutter) py-space-32 md:p-space-60">
                <div className="flex flex-col items-start gap-space-24">
                    <p className="type-b-eb m-0 text-tone-eyebrow">404</p>
                    <h1 className="type-b-h1 m-0 text-tone-strong">
                        Deze pagina kon niet worden gevonden.
                    </h1>
                    <p className="type-b-lead m-0 text-tone-body">
                        Misschien is de pagina verhuisd. Begin opnieuw op de homepage.
                    </p>
                    <Link href="/" className={buttonClasses("secondary")}>
                        Naar de homepage →
                    </Link>
                </div>
            </div>
        </div>
    );
}
