import type { TeamBlock as TeamBlockProps } from "@/payload-types";
import { Wrap } from "@/components/site/Block";
import { CMSLink } from "@/components/ui/Link";
import configPromise from "@payload-config";
import { getPayload, type Where } from "payload";
import React from "react";
import { TeamBlockCarousel } from "./TeamBlockCarousel";

export const TeamBlock: React.FC<TeamBlockProps & { panel?: boolean }> = async (
    props,
) => {
    const {
        eyebrow,
        title,
        titleStyle,
        description,
        type,
        limit,
        sortBy,
        selectedCoaches,
        panel,
    } = props;

    const selectedCoachIds =
        selectedCoaches
            ?.map((coach) => (typeof coach === "number" ? coach : coach?.id))
            .filter((id): id is number => typeof id === "number") ?? [];

    const hasSelectedCoaches = selectedCoachIds.length > 0;

    const payload = await getPayload({ config: configPromise });

    const where: Where = hasSelectedCoaches
        ? { id: { in: selectedCoachIds } }
        : {
              and: [
                  { status: { equals: "active" } },
                  { isCoach: { equals: true } },
              ],
          };

    const { docs: users } = await payload.find({
        collection: "users",
        page: 0,
        limit: hasSelectedCoaches ? 0 : type === "carousel" ? (limit ?? 0) : 0,
        sort: sortBy,
        where,
        // These users are passed to a client component: only send what the cards render.
        select: {
            name: true,
            slug: true,
            subtitle: true,
            about: true,
            avatar: true,
        },
    });

    const orderedUsers = hasSelectedCoaches
        ? selectedCoachIds
              .map((id) => users.find((user) => user.id === id))
              .filter((user): user is (typeof users)[number] => Boolean(user))
        : users;

    const link =
        props.enableLink && props.link ? (
            <CMSLink {...props.link} variant="link" />
        ) : undefined;

    return (
        <Wrap panel={panel}>
            <TeamBlockCarousel
                eyebrow={eyebrow}
                title={title}
                titleStyle={titleStyle}
                description={description}
                type={type}
                users={orderedUsers}
                link={link}
            />
        </Wrap>
    );
};
