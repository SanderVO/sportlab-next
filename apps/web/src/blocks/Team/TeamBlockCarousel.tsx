"use client";

import type { User } from "@/payload-types";

// Only the fields the cards render; the server query selects exactly these.
export type TeamMember = Pick<
    User,
    "id" | "name" | "slug" | "subtitle" | "about" | "avatar"
>;
import { cn } from "@/utilities/ui";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TeamBlockCarouselItem } from "./TeamBlockCarouselItem";

interface Props {
    type: string;
    backgroundColor: string;
    users: TeamMember[];
}

export const TeamBlockCarousel: React.FC<Props> = ({
    type,
    backgroundColor,
    users,
}: Props) => {
    const [emblaRef, emblaApi] = useEmblaCarousel({
        loop: true,
        align: "start",
        containScroll: "trimSnaps",
        active: type === "carousel",
    });

    const [showInfo, setShowInfo] = useState<{ [key: number]: boolean }>({});
    const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

    const hideInfo = () => setShowInfo({});

    useEffect(() => {
        const handlePointerDown = (e: PointerEvent) => {
            if (e.pointerType !== "touch") return;

            const target = e.target;
            if (
                target instanceof Element &&
                target.closest("[data-team-card-cta='true']")
            ) {
                return;
            }

            const tappedIndex = cardRefs.current.findIndex((ref) =>
                ref?.contains(e.target as Node),
            );
            if (tappedIndex >= 0) {
                setShowInfo((prev) => ({ [tappedIndex]: !prev[tappedIndex] }));
            } else {
                setShowInfo({});
            }
        };
        document.addEventListener("pointerdown", handlePointerDown);
        return () =>
            document.removeEventListener("pointerdown", handlePointerDown);
    }, []);

    const teamItemContent = () => (
        <>
            {users &&
                users.map((user: TeamMember, index: number) => (
                    <div
                        key={index}
                        ref={(el) => {
                            cardRefs.current[index] = el;
                        }}
                        className={cn(
                            type === "carousel" &&
                                "flex flex-row items-center text h-full shrink-0 w-[300px] sm:w-[370px] last:mr-4 md:last:mr-6",
                        )}
                    >
                        <TeamBlockCarouselItem
                            showInfo={showInfo[index]}
                            onShow={() => setShowInfo({ [index]: true })}
                            onHide={hideInfo}
                            backgroundColor={backgroundColor}
                            user={user}
                        />
                    </div>
                ))}
        </>
    );

    return (
        <>
            {type === "carousel" && (
                <div className="flex flex-col gap-6 w-full">
                    <div
                        className="w-full overflow-hidden h-full"
                        ref={emblaRef}
                    >
                        <div className="flex flex-row h-full gap-4 md:gap-6">
                            {teamItemContent()}
                        </div>
                    </div>

                    <div className="hidden md:flex flex-row gap-6 items-center justify-center">
                        <div
                            className={cn(
                                "flex justify-center items-center w-14 h-14 rounded-full cursor-pointer",
                                backgroundColor === "backgroundDark"
                                    ? "bg-sand text-background"
                                    : "bg-background text-sand",
                            )}
                            onClick={() => emblaApi?.scrollPrev()}
                        >
                            <ArrowLeftIcon width={32} height={32} />
                        </div>

                        <div
                            className={cn(
                                "flex justify-center items-center w-14 h-14 rounded-full cursor-pointer",
                                backgroundColor === "backgroundDark"
                                    ? "bg-sand text-background"
                                    : "bg-background text-sand",
                            )}
                            onClick={() => emblaApi?.scrollNext()}
                        >
                            <ArrowRightIcon width={32} height={32} />
                        </div>
                    </div>
                </div>
            )}

            {type === "grid" && (
                <div className="w-full overflow-hidden h-full">
                    <div className="h-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8">
                        {teamItemContent()}
                    </div>
                </div>
            )}
        </>
    );
};
