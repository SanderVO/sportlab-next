import RichText from "@/components/RichText";
import type { ColumnsBlock as ColumnsBlockProps } from "@/payload-types";
import { cn } from "@/utilities/ui";

const gridCols: Record<number, string> = {
    2: "lg:grid-cols-2",
    3: "lg:grid-cols-3",
    4: "lg:grid-cols-4",
};

/**
 * Columns inside Content ("Sportlab page blocks"): two to four columns.
 * Tiles: a card per column with a number in Anton and a line of text (two
 * per row on phones). Text with a dividing line: plain columns with a rule
 * between them (stacked with a rule above on phones).
 */
export const ColumnsBlock: React.FC<ColumnsBlockProps> = ({ columns, style }) => {
    if (!columns?.length) return null;

    const tiles = style === "tiles";

    return (
        <div
            className={cn(
                "grid md:grid-cols-2",
                gridCols[columns.length] ?? "lg:grid-cols-3",
                tiles
                    ? "grid-cols-2 gap-space-16"
                    : [
                          "grid-cols-1 gap-space-24 md:gap-space-28",
                          "max-md:[&>*+*]:border-t max-md:[&>*+*]:border-tone-line max-md:[&>*+*]:pt-space-24",
                          "md:[&>*+*]:border-l md:[&>*+*]:border-tone-line md:[&>*+*]:pl-space-28",
                      ],
            )}
        >
            {columns.map((column, index) => (
                <div
                    key={column.id ?? index}
                    className={cn(
                        "flex min-w-0 flex-col",
                        tiles && "rounded-card bg-tone-card p-space-24",
                    )}
                >
                    {column.richText && (
                        <RichText
                            data={column.richText}
                            enableGutter={false}
                            enableProse={false}
                            scale={tiles ? "tile" : "card"}
                            bodyClassName="type-b-small text-tone-body"
                            className="[&>*+*]:mt-space-8!"
                        />
                    )}
                </div>
            ))}
        </div>
    );
};
