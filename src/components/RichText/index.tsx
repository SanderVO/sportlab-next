import { ColumnsBlock as ColumnsBlockComponent } from "@/blocks/Columns/ColumnsBlock";
import { FAQBlock } from "@/blocks/FAQ/FAQBlock";
import { FormBlock } from "@/blocks/Form/FormBlock";
import { ServiceCardBlock } from "@/blocks/ServiceCard/ServiceCardBlock";
import { VirtuagymRosterBlock } from "@/blocks/VirtuagymRoster/VirtuagymRoster";
import { Size, Variant } from "@/lib/ui/variants";
import {
    ColumnsBlock,
    FAQBlock as FAQBlockType,
    ServiceCardBlock as ServiceCardBlockType,
} from "@/payload-types";
import { cn } from "@/utilities/ui";
import {
    DefaultNodeTypes,
    LinkFields,
    SerializedBlockNode,
    SerializedHeadingNode,
    SerializedLinkNode,
    SerializedListItemNode,
    SerializedListNode,
    SerializedTextNode,
    type DefaultTypedEditorState,
} from "@payloadcms/richtext-lexical";
import {
    RichText as ConvertRichText,
    JSXConverter,
    JSXConvertersFunction,
    LinkJSXConverter,
    SerializedLexicalNodeWithParent,
} from "@payloadcms/richtext-lexical/react";
import React from "react";
import { FormBlockType } from "../../blocks/Form/FormBlock";
import { Button } from "../ui/Button";

type NodeTypes = DefaultNodeTypes;

type RichTextLinkFields = LinkFields & {
    buttonSpacing?: "none" | "sm" | "md" | "lg";
    alignment?: "left" | "center";
};

// Buttons in a row sit 12px apart (.hp-btns); the stored spacing only grows that.
const buttonSpacingClasses: Record<
    NonNullable<RichTextLinkFields["buttonSpacing"]>,
    string
> = {
    none: "",
    sm: "mb-2 mx-1",
    md: "mb-3 mx-1.5",
    lg: "mb-4 mx-3",
};

const buttonSpacingClassesLeftAligned: Record<
    NonNullable<RichTextLinkFields["buttonSpacing"]>,
    string
> = {
    none: "",
    sm: "mb-2 mr-2",
    md: "mb-3 mr-3",
    lg: "mb-4 mr-5",
};

type HeadingSize = "sm" | "md" | "lg" | "xl";
type HeadingTag = "h1" | "h2" | "h3" | "h4";
type HeadingRole = "display" | "warm" | "label";

/**
 * Headings follow the design's three type roles ("Sportlab page blocks").
 * The font an editor picked in Payload decides the role; the tag (and the
 * stored size: sm one step down, xl one step up) decides the step on that
 * role's scale; the context (`scale`) decides where the scale starts:
 *
 * - display (Anton, uppercase; the default, and Bebas/Anton): English lines.
 * - warm (Poppins 700; also Montserrat/Open Sans): Dutch headings.
 * - label (Archivo): spaced-caps eyebrows.
 */
type Scale = "default" | "hero" | "column" | "card" | "tile";

const displaySteps = [
    "type-b-hero",
    "type-b-display",
    "type-b-display-l",
    "type-b-display-m",
    "type-b-display-s",
];
const warmSteps = ["type-b-h1", "type-b-h2", "type-b-h3", "type-b-h3"];

// The step an h1 starts on, per role and context.
const scaleStart: Record<Scale, { display: number; warm: number }> = {
    // Full-width text in a section: h1/h2 web-display 96, h3 display-l 58.
    default: { display: 1, warm: 0 },
    // The hero's campaign line: display-xl 116 (64 on phones).
    hero: { display: 0, warm: 1 },
    // Next to a photo or in a 2-column card: display-l 58, web-h2.
    column: { display: 2, warm: 1 },
    // Price cards and 3-column text: display-m 30, web-h3.
    card: { display: 3, warm: 2 },
    // Fact tiles: the number in Anton 40.
    tile: { display: 99, warm: 2 },
};

const tagOffset: Record<HeadingTag, number> = { h1: 0, h2: 0, h3: 1, h4: 2 };
const sizeOffset: Record<HeadingSize, number> = { sm: 1, md: 0, lg: 0, xl: -1 };

const headingClass = (
    scale: Scale,
    role: HeadingRole,
    tag: HeadingTag,
    size: HeadingSize,
) => {
    if (role === "label") return "type-b-eb";

    if (role === "display" && scale === "tile") return "type-b-num";

    const steps = role === "display" ? displaySteps : warmSteps;
    const start = scaleStart[scale][role];
    const step = start + tagOffset[tag] + (sizeOffset[size] ?? 0);
    const min = scale === "hero" ? 0 : 1;

    return steps[Math.min(Math.max(step, min), steps.length - 1)];
};

const roleForFont = (font: unknown): HeadingRole | undefined => {
    switch (font) {
        case "bebas":
        case "anton":
            return "display";
        case "poppins":
        case "montserrat":
        case "openSans":
            return "warm";
        case "archivo":
            return "label";
        default:
            return undefined;
    }
};

/**
 * Text colours stored in Payload, mapped to the ground's tokens: white and
 * black become the ground's strong text, beige and orange its highlight (sand
 * on dark, ink on light). Orange never becomes text: it is only for buttons.
 */
const colorClassFor = (color: unknown): string | undefined => {
    switch (color) {
        case "white":
        case "black":
            return "text-tone-strong";
        case "beige":
        case "orange":
            return "text-tone-hl";
        default:
            return undefined;
    }
};

const phoneRegex =
    /(?:\+\d{1,3}[\s\-.]?\d{1,14}(?:[\s\-.]?\d{1,4})*|(?:\+31|0)[6][\s\-.]?[\d\s\-\.\(\)]{8,})/g;

const normalizePhoneNumber = (phone: string): string => {
    return phone.replace(/[\s\-\.\(\)]/g, "");
};

const createPhoneLinkedContent = (text: string): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;

    const regex = new RegExp(phoneRegex.source, phoneRegex.flags);

    while ((match = regex.exec(text)) !== null) {
        // Add text before the phone number
        if (match.index > lastIndex) {
            parts.push(text.substring(lastIndex, match.index));
        }

        const phoneNumber = match[0];
        const normalized = normalizePhoneNumber(phoneNumber);
        parts.push(
            <a
                key={`phone-${match.index}`}
                href={`tel:${normalized}`}
                className="underline decoration-current underline-offset-2"
            >
                {phoneNumber}
            </a>,
        );

        lastIndex = match.index + phoneNumber.length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
        parts.push(text.substring(lastIndex));
    }

    return parts.length > 0 ? parts : [text];
};

const internalDocToHref = ({ linkNode }: { linkNode: SerializedLinkNode }) => {
    const { value, relationTo } = linkNode.fields.doc!;
    if (typeof value !== "object") {
        throw new Error("Expected value to be an object");
    }
    const slug = value.slug;
    return relationTo === "posts" ? `/posts/${slug}` : `/${slug}`;
};

const textConverter: JSXConverter<SerializedTextNode> = ({
    node,
}: {
    node: SerializedTextNode;
}) => {
    const text = node.text as string;

    const colorClass = colorClassFor(node.$?.color);
    // A display font inside running text is a campaign line: Anton, uppercase.
    const roleClass =
        roleForFont(node.$?.fontFamily) === "display"
            ? "font-display uppercase"
            : undefined;

    let content: React.ReactNode = createPhoneLinkedContent(text);

    // Handle text formatting (bold, italic, underline)
    if (node.format) {
        const format = node.format;

        // Bold (format & 1)
        if (format & 1) {
            content = <strong className="font-semibold text-tone-strong">{content}</strong>;
        }

        // Italic (format & 2)
        if (format & 2) {
            content = <em>{content}</em>;
        }

        // Underline (format & 8)
        if (format & 8) {
            content = <u>{content}</u>;
        }
    }

    if (!colorClass && !roleClass) {
        return <>{content}</>;
    }

    return <span className={cn(colorClass, roleClass)}>{content}</span>;
};

const applyTextFormat = (
    node: SerializedTextNode,
    content: React.ReactNode,
) => {
    if (!node.format) {
        return content;
    }

    let formattedContent = content;

    if (node.format & 1) {
        formattedContent = <strong>{formattedContent}</strong>;
    }

    if (node.format & 2) {
        formattedContent = <em>{formattedContent}</em>;
    }

    if (node.format & 8) {
        formattedContent = <u>{formattedContent}</u>;
    }

    return formattedContent;
};

type HeadingConverterOptions = {
    /** Whether the first h1 in this rich text may stay the page H1. */
    allowH1: boolean;
    /** Tracks the H1 already emitted by this RichText instance. */
    hasH1: { current: boolean };
    scale: Scale;
};

const createHeadingConverter =
    ({
        allowH1,
        hasH1,
        scale,
    }: HeadingConverterOptions): JSXConverter<SerializedHeadingNode> =>
    ({ node }: { node: SerializedHeadingNode }) => {
        const headingSize = (node.children.find(
            (child) => child?.$?.headingSize,
        )?.$?.headingSize ?? "md") as HeadingSize;

        // The first child with a font decides the role for the whole heading.
        const role: HeadingRole =
            roleForFont(
                node.children.find((child) => child?.$?.fontFamily)?.$
                    ?.fontFamily,
            ) ?? "display";

        const content = node.children.map(
            (child: SerializedLexicalNodeWithParent, index: number) => {
                const textNode = (
                    child && "text" in child
                        ? child
                        : {
                              text: "",
                              type: "text",
                              version: 1,
                          }
                ) as SerializedTextNode;

                const text = textNode.text as string;

                return (
                    <span
                        key={"child-" + index}
                        className={cn(
                            "block",
                            colorClassFor(child?.$?.color) ??
                                (role === "label"
                                    ? "text-tone-eyebrow"
                                    : "text-tone-strong"),
                        )}
                    >
                        {applyTextFormat(textNode, text)}
                    </span>
                );
            },
        );

        const authoredTag = node.tag;
        // Editors use h1 for the large display style in almost every block.
        // Only the first heading of the hero may stay an <h1>; everything else
        // is demoted to <h2> but keeps the authored size classes.
        const renderedTag =
            authoredTag === "h1" && (!allowH1 || hasH1.current)
                ? "h2"
                : authoredTag;

        const sizeTag: HeadingTag = (
            ["h1", "h2", "h3", "h4"].includes(authoredTag) ? authoredTag : "h4"
        ) as HeadingTag;

        const className = cn(
            "m-0",
            headingClass(scale, role, sizeTag, headingSize),
        );

        if (renderedTag === "h1") hasH1.current = true;

        switch (renderedTag) {
            case "h1":
                return <h1 className={className}>{content}</h1>;
            case "h2":
                return <h2 className={className}>{content}</h2>;
            case "h3":
                return <h3 className={className}>{content}</h3>;
            case "h4":
                return <h4 className={className}>{content}</h4>;
            default:
                return <h5 className={className}>{content}</h5>;
        }
    };

const linkConverter: JSXConverter<SerializedLinkNode> = ({
    node,
    nodesToJSX,
}) => {
    const {
        doc,
        linkType,
        newTab,
        url,
        variant,
        size,
        buttonSpacing,
        alignment,
    } = node.fields as RichTextLinkFields;
    const label = nodesToJSX({ nodes: node.children });

    const href =
        linkType === "internal" &&
        typeof doc?.value === "object" &&
        doc.value.slug
            ? `${
                  doc?.relationTo !== "pages"
                      ? `/${doc?.relationTo === "users" ? "team" : doc?.relationTo}`
                      : ""
              }/${doc.value.slug}`
            : url;

    const isLeftAligned = alignment === "left" || !alignment;
    const spacingClasses = isLeftAligned
        ? buttonSpacingClassesLeftAligned
        : buttonSpacingClasses;
    const spacingClass =
        variant !== "inline" ? spacingClasses[buttonSpacing ?? "md"] : "";

    const button = (
        <Button
            url={href}
            newTab={newTab}
            variant={variant as Variant}
            size={size as Size}
        >
            {label}
        </Button>
    );

    if (variant === "inline") {
        return button;
    }

    return (
        <span className={cn("inline-block align-top", spacingClass)}>
            {button}
        </span>
    );
};

const listConverter: JSXConverter<SerializedListNode> = ({
    node,
    nodesToJSX,
}) => {
    const children = nodesToJSX({ nodes: node.children });

    if (node.listType === "number") {
        return (
            <ol className="list-decimal space-y-2 pl-6 marker:font-semibold marker:text-tone-strong">
                {children}
            </ol>
        );
    }

    return (
        <ul className="list-disc space-y-2 pl-6 marker:text-tone-strong">
            {children}
        </ul>
    );
};

const listItemConverter: JSXConverter<SerializedListItemNode> = ({
    node,
    nodesToJSX,
}) => {
    const children = nodesToJSX({ nodes: node.children });
    return <li>{children}</li>;
};

const createJsxConverters = (
    allowH1: boolean,
    scale: Scale,
): JSXConvertersFunction<NodeTypes> => {
    // One H1 per rich text instance; nested RichText components get their own.
    const hasH1 = { current: false };

    return ({ defaultConverters }) => ({
        ...defaultConverters,
        ...LinkJSXConverter({ internalDocToHref }),
        text: textConverter,
        heading: createHeadingConverter({ allowH1, hasH1, scale }),
        // Empty paragraphs were spacers in the old layout. They render
        // nothing, so the spacing rules (and a title with no eyebrow above
        // it) see only real content.
        paragraph: (args) => {
            const isEmpty = args.node.children.every(
                (child) =>
                    child.type === "linebreak" ||
                    (child.type === "text" &&
                        !(child as SerializedTextNode).text.trim()),
            );

            if (isEmpty) return null;

            const converter = defaultConverters.paragraph;

            return typeof converter === "function" ? converter(args) : null;
        },
        quote: ({ node, nodesToJSX }) => (
            // A quote is an English campaign line (PullQuote / .hp-pull).
            <blockquote className="type-b-pull m-0 border-l-[6px] border-tone-strong py-1 pl-6 text-tone-strong md:pl-7">
                {nodesToJSX({ nodes: node.children })}
            </blockquote>
        ),
        link: linkConverter,
        button: linkConverter,
        list: listConverter,
        listitem: listItemConverter,
        blocks: {
            formBlock: ({
                node,
            }: {
                node: SerializedBlockNode<FormBlockType>;
            }) => <FormBlock {...node.fields} />,
            columnsBlock: ({
                node,
            }: {
                node: SerializedBlockNode<ColumnsBlock>;
            }) => <ColumnsBlockComponent {...node.fields} />,
            virtuagymRosterBlock: () => {
                return <VirtuagymRosterBlock />;
            },
            serviceCardBlock: ({
                node,
            }: {
                node: SerializedBlockNode<ServiceCardBlockType>;
            }) => {
                return <ServiceCardBlock {...node.fields} />;
            },
            faqBlock: ({
                node,
            }: {
                node: SerializedBlockNode<FAQBlockType>;
            }) => {
                return <FAQBlock {...node.fields} />;
            },
        },
    });
};

type Props = {
    data: DefaultTypedEditorState;
    /** Wrap the text in the website container (hp-wrap). */
    enableGutter?: boolean;
    /** Long-form reading: limit the text to web-measure (680px). */
    enableProse?: boolean;
    /**
     * Keep the first h1 in this rich text as the page H1. Use it only for the
     * page's hero; all other rich text demotes h1 to a visually identical h2.
     */
    allowH1?: boolean;
    /**
     * Heading sizes: "default" for a full-width section, "column" one step
     * smaller for text inside a column or card, "hero" for the hero's hp-d-xl.
     */
    scale?: Scale;
    /** The running-text style; hp-body on the ground's body colour by default. */
    bodyClassName?: string;
} & React.HTMLAttributes<HTMLDivElement>;

/**
 * Rich text from Payload, styled with the design system's website type: body
 * in b-body on the ground's tone, headings by role (see headingClass), links
 * and buttons from the Button component. Content stays as entered.
 */
export default function RichText(props: Props) {
    const {
        className,
        enableProse = true,
        enableGutter = true,
        allowH1 = false,
        scale = "default",
        bodyClassName = "type-b-body text-tone-body",
        ...rest
    } = props;

    return (
        <ConvertRichText
            converters={createJsxConverters(allowH1, scale)}
            className={cn(
                "payload-richtext",
                bodyClassName,
                // Justified text from the editor reads badly; it starts left instead.
                "[&_[style*=justify]]:text-start!",
                "[&>*+*]:mt-space-16 [&>*+:is(h1,h2,h3,h4)]:mt-space-32",
                "[&_a:not([class])]:font-semibold [&_a:not([class])]:text-tone-strong [&_a:not([class])]:underline [&_a:not([class])]:decoration-2 [&_a:not([class])]:underline-offset-4",
                enableGutter && "hp-wrap",
                enableProse && "[&>*]:max-w-web-measure",
                className,
            )}
            {...rest}
        />
    );
}
