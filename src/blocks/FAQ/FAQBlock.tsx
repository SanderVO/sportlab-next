import RichText from "@/components/RichText";
import Script from "next/script";
import React from "react";

import type { FAQBlock as FAQBlockProps } from "@/payload-types";

type LexicalNodeLike = {
    type?: string;
    text?: string;
    children?: LexicalNodeLike[];
};

const lexicalToPlainText = (nodes: LexicalNodeLike[] = []): string => {
    return nodes
        .map((node: LexicalNodeLike) => {
            const selfText = typeof node.text === "string" ? node.text : "";
            const childText = Array.isArray(node.children)
                ? lexicalToPlainText(node.children)
                : "";
            const combined = `${selfText}${childText}`.trim();

            if (!combined) {
                return "";
            }

            return node.type === "paragraph" || node.type === "heading"
                ? `${combined}\n`
                : combined;
        })
        .join(" ")
        .replace(/\s*\n\s*/g, " ")
        .replace(/\s+/g, " ")
        .trim();
};

export const FAQBlock: React.FC<FAQBlockProps> = ({ id, items }) => {
    if (!items || items.length === 0) {
        return null;
    }

    const mainEntity = items
        .map((item) => {
            const question = item.question?.trim();
            const answer = lexicalToPlainText(item.answer?.root?.children);

            if (!question || !answer) {
                return null;
            }

            return {
                "@type": "Question",
                name: question,
                acceptedAnswer: {
                    "@type": "Answer",
                    text: answer,
                },
            };
        })
        .filter(
            (entity): entity is NonNullable<typeof entity> => entity !== null,
        );

    const faqJsonLd =
        mainEntity.length > 0
            ? {
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  mainEntity,
              }
            : null;

    return (
        <>
            {faqJsonLd && (
                <Script
                    id={`faq-jsonld-${id}`}
                    type="application/ld+json"
                    strategy="afterInteractive"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify(faqJsonLd).replace(
                            /</g,
                            "\\u003c",
                        ),
                    }}
                />
            )}

            {/* Questions and answers ("Sportlab page blocks", .b-faq): native
                <details>, the first one open. The +/– marker is a 36px ring that
                fills with the ground's button colour when open. */}
            <div className="w-full border-b border-tone-line">
                {items.map((item, index) => (
                    <details
                        key={item.id ?? index}
                        open={index === 0}
                        className="group border-t border-tone-line"
                    >
                        <summary className="type-b-question flex cursor-pointer list-none items-center justify-between gap-space-24 py-space-16 text-tone-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring md:py-space-22 [&::-webkit-details-marker]:hidden">
                            {item.question}
                            <span
                                aria-hidden="true"
                                className="inline-flex size-9 flex-none items-center justify-center rounded-full border-[1.5px] border-tone-strong type-b-marker text-tone-strong group-open:border-tone-secondary group-open:bg-tone-secondary group-open:text-tone-on-secondary"
                            >
                                <span className="group-open:hidden">+</span>
                                <span className="hidden group-open:inline">
                                    –
                                </span>
                            </span>
                        </summary>

                        <RichText
                            className="pb-space-24 md:pr-space-60"
                            data={item.answer}
                            enableGutter={false}
                            enableProse={false}
                        />
                    </details>
                ))}
            </div>
        </>
    );
};
