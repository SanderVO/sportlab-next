import type { Event } from "@/payload-types";
import { cn } from "@/utilities/ui";
import { LinkJSXConverter, RichText } from "@payloadcms/richtext-lexical/react";
import type {
    DefaultNodeTypes,
    DefaultTypedEditorState,
} from "@payloadcms/richtext-lexical";
import type {
    SerializedHeadingNode,
    SerializedLinkNode,
    SerializedListNode,
    SerializedParagraphNode,
} from "@payloadcms/richtext-lexical";
import type {
    JSXConverter,
    JSXConvertersFunction,
} from "@payloadcms/richtext-lexical/react";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null;

const internalDocToHref = ({ linkNode }: { linkNode: SerializedLinkNode }) => {
    const doc = linkNode.fields.doc;
    const value = doc?.value;

    if (!doc || !isRecord(value)) return "";

    const slug = value.slug;

    if (typeof slug !== "string" || !slug) return "";

    if (doc.relationTo === "posts") return `/blog/${slug}`;
    if (doc.relationTo === "users") return `/team/${slug}`;
    if (doc.relationTo === "pages") return slug === "home" ? "/" : `/${slug}`;

    return `/${slug}`;
};

const headingConverter: JSXConverter<SerializedHeadingNode> = ({
    node,
    nodesToJSX,
}) => {
    const children = nodesToJSX({ nodes: node.children });

    switch (node.tag) {
        case "h2":
            return (
                <h2 className="type-web-h3 mt-space-16 text-text-strong first:mt-0 lg:mt-space-28 lg:type-web-h2">
                    {children}
                </h2>
            );
        case "h3":
            return (
                <h3 className="type-web-h3 mt-space-16 text-text-strong first:mt-0 lg:mt-space-24">
                    {children}
                </h3>
            );
        case "h4":
            return (
                <h4 className="type-web-h3 mt-space-16 text-text-strong first:mt-0 lg:mt-space-24">
                    {children}
                </h4>
            );
        default:
            return (
                <h2 className="type-web-h3 mt-space-16 text-text-strong first:mt-0 lg:mt-space-28 lg:type-web-h2">
                    {children}
                </h2>
            );
    }
};

const paragraphConverter: JSXConverter<SerializedParagraphNode> = ({
    node,
    nodesToJSX,
}) => (
    <p className="type-lead text-text-body lg:type-web-body">
        {nodesToJSX({ nodes: node.children })}
    </p>
);

const listConverter: JSXConverter<SerializedListNode> = ({
    node,
    nodesToJSX,
}) => {
    const children = nodesToJSX({ nodes: node.children });
    const className = "type-lead pl-6 text-text-body lg:type-web-body";

    if (node.listType === "number") {
        return <ol className={cn(className, "list-decimal")}>{children}</ol>;
    }

    return <ul className={cn(className, "list-disc")}>{children}</ul>;
};

const createConverters =
    (): JSXConvertersFunction<DefaultNodeTypes> =>
    ({ defaultConverters }) => ({
        ...defaultConverters,
        ...LinkJSXConverter({ internalDocToHref }),
        heading: headingConverter,
        paragraph: paragraphConverter,
        list: listConverter,
        listitem: ({ node, nodesToJSX }) => (
            <li className="marker:text-text-strong">
                {nodesToJSX({ nodes: node.children })}
            </li>
        ),
    });

const converters = createConverters();

type Props = {
    data: NonNullable<Event["content"]>;
    className?: string;
};

export function EventContent({ data, className }: Props) {
    return (
        <RichText
            className={cn(
                "flex flex-col gap-5 [&_a]:text-text-strong [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-text-body [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-focus-ring [&_strong]:font-semibold [&_strong]:text-text-strong",
                className,
            )}
            converters={converters}
            data={data as DefaultTypedEditorState}
        />
    );
}
