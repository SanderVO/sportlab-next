import { LivePreviewListener } from "@/components/LivePreviewListener";
import { Media } from "@/components/Media";
import {
    PayloadRedirects,
    applyPayloadRedirects,
} from "@/components/PayloadRedirects";
import RichText from "@/components/RichText";
import { buttonClasses } from "@/components/ui/Button";
import configPromise from "@payload-config";
import type { Metadata } from "next";
import { draftMode } from "next/headers";
import Link from "next/link";
import { getPayload } from "payload";
import { cache } from "react";

type Args = {
    params: Promise<{
        slug?: string;
    }>;
};

// Revalidated on edit via revalidatePath in the Users hook; this is the fallback window.
export const revalidate = 86400;

// Render on first visit instead of at build time, so the build needs no database.
export async function generateStaticParams() {
    return [];
}

const queryUserBySlug = cache(async ({ slug }: { slug: string }) => {
    const { isEnabled: draft } = await draftMode();

    const payload = await getPayload({ config: configPromise });

    const result = await payload.find({
        collection: "users",
        draft,
        limit: 1,
        overrideAccess: draft,
        pagination: false,
        where: {
            slug: {
                equals: slug,
            },
        },
    });

    return result.docs?.[0] || null;
});

export async function generateMetadata({
    params: paramsPromise,
}: Args): Promise<Metadata> {
    const { slug = "" } = await paramsPromise;
    const decodedSlug = decodeURIComponent(slug);
    const user = await queryUserBySlug({ slug: decodedSlug });

    if (!user) return {};

    return {
        title: user.name + " - Coach bij Sportlab Groningen",
        description: user?.about,
        robots: "noindex, nofollow",
    };
}

export default async function Coach({ params: paramsPromise }: Args) {
    const { isEnabled: draft } = await draftMode();
    const { slug = "" } = await paramsPromise;
    const decodedSlug = decodeURIComponent(slug);
    const url = "/team/" + decodedSlug;
    const user = await queryUserBySlug({ slug: decodedSlug });

    if (!user) {
        await applyPayloadRedirects({ url });

        return null;
    }

    return (
        <article className="tone-page py-space-60 md:py-space-80">
            <PayloadRedirects disableNotFound url={url} />

            {draft && <LivePreviewListener />}

            {/* A coach: the 4:5 photo beside their story, like the Content split (.b-split). */}
            <div className="b-wrap grid grid-cols-1 items-start gap-space-32 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-space-60">
                <div className="flex flex-col gap-space-16 md:sticky md:top-[120px]">
                    <div className="bg-photo-placeholder relative aspect-4/5 overflow-hidden rounded-card">
                        {user.avatar && (
                            <Media
                                fill
                                priority
                                resource={user.avatar}
                                htmlElement={null}
                                alt={user.name ?? ""}
                                size="(max-width: 1024px) 100vw, 480px"
                                pictureClassName="absolute inset-0"
                                imgClassName="object-cover object-top"
                            />
                        )}
                    </div>

                    <div>
                        <p className="type-b-name m-0 text-text-strong">
                            {user.name}
                        </p>
                        {user.subtitle && (
                            <p className="type-b-small m-0 text-text-muted">
                                {user.subtitle}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex flex-col items-start gap-space-32">
                    <Link href="/team" className={buttonClasses("link")}>
                        ← Het team
                    </Link>

                    {user.content && (
                        <RichText
                            data={user.content}
                            enableGutter={false}
                            enableProse={true}
                            allowH1
                        />
                    )}
                </div>
            </div>
        </article>
    );
}
