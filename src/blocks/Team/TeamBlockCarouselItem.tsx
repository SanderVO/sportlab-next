import { Photo, PhotoWordmark } from "@/components/site/Block";
import { cn } from "@/utilities/ui";
import Link from "next/link";
import type { TeamMember } from "./TeamBlockCarousel";

/**
 * A coach (.b-member): the photo (4:5 in the carousel, 3:4 in the grid), the
 * name and the role. Without a photo the frame shows the SPORTLAB wordmark.
 * The card links to the coach's page.
 */
export const TeamBlockCarouselItem = ({
    user,
    compact,
}: {
    user: TeamMember;
    /** The grid: smaller name, 3:4 photo. */
    compact?: boolean;
}) => {
    if (!user) {
        return null;
    }

    const card = (
        <>
            <Photo
                resource={user.avatar}
                alt={user.name ?? ""}
                ratio={compact ? "3/4" : "4/5"}
                sizes="(max-width: 768px) 62vw, (max-width: 1024px) 33vw, 290px"
                imgClassName="object-top"
            >
                {!user.avatar && <PhotoWordmark />}
            </Photo>

            <span className="flex flex-col gap-1">
                <b
                    className={cn(
                        "text-tone-strong",
                        compact ? "type-b-who" : "type-b-name",
                    )}
                >
                    {user.name}
                </b>
                {user.subtitle && (
                    <span className="type-b-small text-tone-muted">
                        {user.subtitle}
                    </span>
                )}
            </span>
        </>
    );

    const className = cn(
        "m-0 flex flex-col no-underline",
        compact ? "gap-space-8" : "gap-space-16",
    );

    if (!user.slug) return <div className={className}>{card}</div>;

    return (
        <Link
            href={`/team/${user.slug}`}
            className={cn(
                className,
                "rounded-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring",
            )}
        >
            {card}
        </Link>
    );
};
