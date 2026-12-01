import { Size, Variant } from "@/lib/ui/variants";
import { Page, Post, User } from "@/payload-types";
import { hrefForLink } from "../Header/hrefForLink";
import { Button } from "./Button";

// Label colours stored in Payload, mapped to the ground's text tokens. Orange
// is only for buttons, so an orange label keeps the ground's own colour.
const labelColorClasses: Record<string, string> = {
    beige: "text-tone-hl",
    neutral: "text-tone-muted",
    white: "text-tone-strong",
};

export type LinkProps = {
    children?: React.ReactNode;
    className?: string;
    label?: string | null;
    labelColor?: string | null;
    newTab?: boolean | null;
    reference?: {
        relationTo: "pages" | "posts" | "users";
        value: Page | Post | User | string | number;
    } | null;
    type?: "custom" | "reference" | null | undefined;
    url?: string | null;
    size?: Size | null;
    variant?: Variant | null;
};

export const CMSLink: React.FC<LinkProps> = (props) => {
    const {
        reference,
        type,
        newTab,
        url,
        variant,
        size,
        label,
        labelColor,
        className,
        children,
    } = props;

    const href = hrefForLink({ reference, type, url });

    const labelNode =
        label && !children ? (
            labelColor &&
            labelColor !== "default" &&
            labelColorClasses[labelColor] ? (
                <span className={labelColorClasses[labelColor]}>{label}</span>
            ) : (
                label
            )
        ) : null;

    return (
        <Button
            url={href}
            newTab={newTab}
            variant={variant as Variant}
            size={size as Size}
            classes={className}
        >
            {labelNode}
            {children}
        </Button>
    );
};
