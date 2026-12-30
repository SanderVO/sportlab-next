import type { DefaultNodeTypes } from "@payloadcms/richtext-lexical";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import {
    RichText as LexicalRichText,
    type JSXConvertersFunction,
} from "@payloadcms/richtext-lexical/react";

import { cn } from "@/utilities/ui";
import { linkClasses } from "./styles";

/** The website's page of a linked document, or null for one that has no page. */
const websitePath = (relationTo: string, value: unknown): string | null => {
    if (typeof value !== "object" || value === null || !("slug" in value)) {
        return null;
    }

    const { slug } = value;

    if (typeof slug !== "string" || !slug) return null;
    if (relationTo === "pages") return slug === "home" ? "/" : `/${slug}`;
    if (relationTo === "posts") return `/blog/${slug}`;
    if (relationTo === "events") return `/evenementen/${slug}`;

    return null;
};

/** The text sits under an h2 of the page, so its own headings go one level down. */
const converters: JSXConvertersFunction<DefaultNodeTypes> = ({
    defaultConverters,
}) => ({
    ...defaultConverters,
    paragraph: ({ node, nodesToJSX }) => (
        <p className="m-0">{nodesToJSX({ nodes: node.children })}</p>
    ),
    heading: ({ node, nodesToJSX }) => {
        const children = nodesToJSX({ nodes: node.children });

        return node.tag === "h1" || node.tag === "h2" ? (
            <h3 className="m-0 mt-2 type-app-notice-title text-text-strong first:mt-0">
                {children}
            </h3>
        ) : (
            <h4 className="m-0 mt-1 type-app-row-title text-text-strong first:mt-0">
                {children}
            </h4>
        );
    },
    list: ({ node, nodesToJSX }) => {
        const children = nodesToJSX({ nodes: node.children });
        const className = "m-0 flex flex-col gap-1.5 pl-6";

        return node.listType === "number" ? (
            <ol className={cn(className, "list-decimal")}>{children}</ol>
        ) : (
            <ul className={cn(className, "list-disc")}>{children}</ul>
        );
    },
    listitem: ({ node, nodesToJSX }) => (
        <li>{nodesToJSX({ nodes: node.children })}</li>
    ),
    link: ({ node, nodesToJSX }) => {
        const children = nodesToJSX({ nodes: node.children });
        const { doc, linkType, newTab, url } = node.fields;
        const href =
            linkType === "internal"
                ? doc && websitePath(doc.relationTo, doc.value)
                : url;

        if (!href) return <span>{children}</span>;

        return (
            <a
                href={href}
                className={linkClasses()}
                {...(newTab && {
                    target: "_blank",
                    rel: "noopener noreferrer",
                })}
            >
                {children}
            </a>
        );
    },
});

/** Text from the CMS in the member zone's own type: an event's content, a program's description. */
export function RichText({ data }: { data: SerializedEditorState }) {
    return (
        <LexicalRichText
            converters={converters}
            data={data}
            className="flex flex-col gap-3 break-words type-web-small text-text-body [&_strong]:font-semibold [&_strong]:text-text-strong"
        />
    );
}
