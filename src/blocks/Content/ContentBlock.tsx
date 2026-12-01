import RichText from "@/components/RichText";
import { BlockHead, BlockTitle, Eyebrow, Photo, Wrap } from "@/components/site/Block";
import { groundFor, toneClass, type Ground } from "@/components/site/tone";
import { CMSLink } from "@/components/ui/Link";
import type { ContentBlock as ContentBlockProps } from "@/payload-types";
import { cn } from "@/utilities/ui";
import React from "react";

type Column = NonNullable<ContentBlockProps["columns"]>[number];
type Props = ContentBlockProps & { ground?: Ground; panel?: boolean };

const isSplit = (col?: Column) =>
    col?.contentPosition === "contentLeft" ||
    col?.contentPosition === "contentRight";

/**
 * "Volledig" next to the text: the photo runs to the edge of the screen, so
 * the block has no container and no section padding (RenderBlocks asks).
 */
export const isBleedContent = (block: {
    blockType?: string;
    columns?: Column[] | null;
    layoutWidth?: string | null;
}) =>
    block.blockType === "content" &&
    block.layoutWidth !== "panel" &&
    block.columns?.length === 1 &&
    isSplit(block.columns[0]) &&
    block.columns[0].imageSize === "imageFull";

const hasFaq = (col?: Column) =>
    JSON.stringify(col?.richText ?? {}).includes('"blockType":"faqBlock"');

/**
 * The Content block ("Sportlab page blocks"):
 *
 * - One column, text next to a photo: the intro split. Gecentreerd is a 4:5
 *   photo, Volledig (top gecropt) 3:2 from the top, Volledig runs to the edge.
 * - Photo on top, text below: two columns are cards (the homepage services),
 *   three or more are plain columns. A column with its own background
 *   becomes a panel on that ground.
 * - Text only: one column is a closing call to action; more are text columns
 *   with a dividing line; text next to questions and answers is the FAQ grid.
 */
export const ContentBlock: React.FC<Props> = (props) => {
    const {
        columns,
        eyebrow,
        title,
        titleStyle,
        introduction,
        links,
        panel,
        ground = groundFor(props.backgroundColor),
    } = props;

    const cols = columns ?? [];
    const linkRow =
        links && links.length > 0 ? (
            <div className="flex flex-wrap items-center gap-space-24">
                {links.map(({ link, id }, index) => (
                    <CMSLink key={id ?? index} {...link} variant="link" />
                ))}
            </div>
        ) : undefined;

    const intro = introduction ? (
        <RichText
            data={introduction}
            enableGutter={false}
            enableProse={false}
            bodyClassName="type-b-lead text-tone-body"
            className="max-w-[640px]"
        />
    ) : undefined;

    if (
        isBleedContent({
            blockType: "content",
            columns: cols,
            layoutWidth: panel ? "panel" : "full",
        })
    ) {
        return (
            <BleedSplit
                column={cols[0]}
                eyebrow={eyebrow}
                title={title}
                titleStyle={titleStyle}
            />
        );
    }

    return (
        <Wrap panel={panel}>
            <BlockHead
                eyebrow={eyebrow}
                title={title}
                titleStyle={titleStyle}
                intro={intro}
                aside={linkRow}
            />

            <Columns columns={cols} ground={ground} />
        </Wrap>
    );
};

function Columns({ columns, ground }: { columns: Column[]; ground: Ground }) {
    if (columns.length === 0) return null;

    // Text next to a photo: each column is its own row.
    if (columns.every(isSplit)) {
        return (
            <div className="flex flex-col gap-space-60">
                {columns.map((col, index) => (
                    <Split key={col.id ?? index} column={col} priority={index === 0} />
                ))}
            </div>
        );
    }

    const textOnly = columns.every(
        (col) => col.contentPosition === "contentOnly",
    );

    if (textOnly) {
        // One column: the closing call to action (or any single text column).
        if (columns.length === 1) {
            return <ColumnText column={columns[0]} scale="default" />;
        }

        // Text next to questions and answers: the FAQ grid (1 : 1.7).
        if (columns.length === 2 && hasFaq(columns[1]) && !hasFaq(columns[0])) {
            return (
                <div className="grid grid-cols-1 items-start gap-space-32 md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] md:gap-space-60">
                    <ColumnText column={columns[0]} scale="column" />
                    <ColumnText column={columns[1]} scale="column" />
                </div>
            );
        }

        // Text columns with a dividing line between them.
        return (
            <div
                className={cn(
                    "grid grid-cols-1 gap-space-24 md:grid-cols-2 md:gap-space-28",
                    columns.length >= 3 && "lg:grid-cols-3",
                    "max-md:[&>*+*]:border-t max-md:[&>*+*]:border-tone-line max-md:[&>*+*]:pt-space-24",
                    "md:[&>*+*]:border-l md:[&>*+*]:border-tone-line md:[&>*+*]:pl-space-28",
                )}
            >
                {columns.map((col, index) => (
                    <ColumnText key={col.id ?? index} column={col} scale="card" />
                ))}
            </div>
        );
    }

    // Photo on top, text below. Two columns are cards, three or more plain.
    const asCards = columns.length <= 2;

    return (
        <div
            className={cn(
                "grid grid-cols-1 gap-space-24 md:grid-cols-2 md:gap-space-28",
                !asCards && "items-start lg:grid-cols-3",
            )}
        >
            {columns.map((col, index) =>
                asCards ? (
                    <Card key={col.id ?? index} column={col} ground={ground} />
                ) : (
                    <Plain key={col.id ?? index} column={col} />
                ),
            )}
        </div>
    );
}

function ColumnText({
    column,
    scale,
}: {
    column: Column;
    scale: "default" | "column" | "card";
}) {
    const colGround = column.backgroundColor
        ? groundFor(column.backgroundColor)
        : null;

    return (
        <div
            className={cn(
                "flex min-w-0 flex-col",
                colGround && [
                    toneClass[colGround],
                    "rounded-card p-space-24 md:p-space-32",
                ],
            )}
        >
            {column.richText && (
                <RichText
                    data={column.richText}
                    enableGutter={false}
                    enableProse={false}
                    scale={scale}
                    bodyClassName={
                        scale === "card"
                            ? "type-b-small text-tone-body"
                            : "type-b-body text-tone-body"
                    }
                />
            )}
        </div>
    );
}

/** The haakje sticker on a column photo (.sl-sticker-label). */
function Sticker({ column }: { column: Column }) {
    if (!column.sticker) return null;

    return (
        <span
            className={cn(
                "type-b-sticker absolute top-space-24 left-space-24 z-1 inline-flex items-center rounded-sticker px-space-16 py-3",
                column.stickerStyle === "sand"
                    ? "bg-sand text-ink"
                    : "bg-ink text-white",
            )}
        >
            {column.sticker}
        </span>
    );
}

/** Text and a framed photo side by side (.b-split). */
function Split({ column, priority }: { column: Column; priority?: boolean }) {
    const topCut = column.imageSize === "imageTopCut";
    const photo = (
        <Photo
            resource={column.media}
            ratio={topCut ? "3/2" : "4/5"}
            imgClassName={topCut ? "object-top" : undefined}
            priority={priority}
            sizes="(max-width: 768px) 100vw, 570px"
        >
            <Sticker column={column} />
        </Photo>
    );
    const text = (
        <div className="flex min-w-0 flex-col gap-space-32">
            {column.richText && (
                <RichText
                    data={column.richText}
                    enableGutter={false}
                    enableProse={false}
                    scale="column"
                />
            )}
        </div>
    );

    return (
        <div className="grid grid-cols-1 items-start gap-space-32 md:grid-cols-2 md:gap-space-60">
            {column.contentPosition === "contentRight" ? (
                <>
                    {photo}
                    {text}
                </>
            ) : (
                <>
                    {text}
                    {photo}
                </>
            )}
        </div>
    );
}

/** Volledig: the photo fills half the screen, the text sits beside it (.b-bleed). */
function BleedSplit({
    column,
    eyebrow,
    title,
    titleStyle,
}: {
    column: Column;
    eyebrow?: string | null;
    title?: string | null;
    titleStyle?: "display" | "warm" | null;
}) {
    const photo = (
        <div className="relative min-h-[320px] overflow-hidden max-md:order-first md:min-h-0">
            <Photo
                resource={column.media}
                className="absolute inset-0 rounded-none"
                sizes="(max-width: 768px) 100vw, 50vw"
            >
                <Sticker column={column} />
            </Photo>
        </div>
    );

    return (
        <div className="grid grid-cols-1 md:min-h-[640px] md:grid-cols-2">
            {column.contentPosition === "contentRight" && photo}
            <div className="flex flex-col items-start justify-center gap-space-24 px-(--web-gutter) py-space-60 md:px-space-60 md:py-space-80">
                {(eyebrow || title) && (
                    <div className="flex flex-col items-start gap-space-16">
                        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
                        {title && (
                            <BlockTitle style={titleStyle} size="display-l">
                                {title}
                            </BlockTitle>
                        )}
                    </div>
                )}
                {column.richText && (
                    <RichText
                        data={column.richText}
                        enableGutter={false}
                        enableProse={false}
                        scale="column"
                        className="w-full max-w-web-measure"
                    />
                )}
            </div>
            {column.contentPosition !== "contentRight" && photo}
        </div>
    );
}

/** A card (.b-card): 12px photo inset, the text below. Volledig takes the photo to the card's edge. */
function Card({ column, ground }: { column: Column; ground: Ground }) {
    const colGround = column.backgroundColor
        ? groundFor(column.backgroundColor)
        : null;
    const own = colGround && colGround !== ground;
    const full = column.imageSize === "imageFull";
    const topCut = column.imageSize === "imageTopCut";

    return (
        <article
            className={cn(
                "flex flex-col gap-space-24 rounded-card p-3 pb-space-24",
                own ? toneClass[colGround] : "bg-tone-card",
            )}
        >
            {column.media && (
                <Photo
                    resource={column.media}
                    ratio={topCut ? "16/10" : "3/2"}
                    imgClassName={topCut ? "object-top" : undefined}
                    className={full ? "-mx-3 -mt-3 rounded-b-none" : undefined}
                    sizes="(max-width: 768px) 100vw, 590px"
                >
                    <Sticker column={column} />
                </Photo>
            )}
            <div className="flex flex-col items-start gap-space-16 px-3">
                {column.richText && (
                    <RichText
                        data={column.richText}
                        enableGutter={false}
                        enableProse={false}
                        scale="column"
                    />
                )}
            </div>
        </article>
    );
}

/** A plain column (.b-plain): photo on top, no card. A column with a background is a panel. */
function Plain({ column }: { column: Column }) {
    const colGround = column.backgroundColor
        ? groundFor(column.backgroundColor)
        : null;
    const ratio =
        column.imageSize === "imageTopCut"
            ? "16/10"
            : column.imageSize === "imageFull"
              ? "4/5"
              : "3/2";

    return (
        <article
            className={cn(
                "flex min-w-0 flex-col items-stretch gap-space-16",
                colGround && [toneClass[colGround], "rounded-card p-space-32"],
            )}
        >
            {column.media && !colGround && (
                <Photo
                    resource={column.media}
                    ratio={ratio}
                    imgClassName={
                        column.imageSize === "imageTopCut" ? "object-top" : undefined
                    }
                    sizes="(max-width: 768px) 100vw, 390px"
                >
                    <Sticker column={column} />
                </Photo>
            )}
            {column.richText && (
                <RichText
                    data={column.richText}
                    enableGutter={false}
                    enableProse={false}
                    scale="card"
                    bodyClassName="type-b-small text-tone-body"
                />
            )}
        </article>
    );
}
