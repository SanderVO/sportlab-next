import { Size, textVariants, uiVariants, Variant } from "@/lib/ui/variants";
import { cn } from "@/utilities/ui";
import Link from "next/link";

export type ButtonProps = {
    url?: string | null;
    newTab?: boolean | null;
    variant?: Variant;
    size?: Size;
    classes?: string;
    children?: React.ReactNode;
};

const isValidUrl = (url?: string | null): url is string =>
    !!url &&
    (url.startsWith("/") ||
        url.startsWith("#") ||
        url.startsWith("mailto:") ||
        url.startsWith("tel:") ||
        (() => {
            try {
                return new URL(url).hostname.length > 0;
            } catch {
                return false;
            }
        })());

export const buttonClasses = (
    variant: Variant = "ink",
    size: Size = "md",
    classes?: string,
) =>
    cn(
        !textVariants.includes(variant) && [
            uiVariants.base,
            uiVariants.sizes[size],
        ],
        textVariants.includes(variant) &&
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
        uiVariants.variants[variant] ?? uiVariants.variants.ink,
        classes,
    );

export const Button: React.FC<
    ButtonProps & React.ButtonHTMLAttributes<HTMLButtonElement>
> = (props) => {
    const {
        url,
        newTab,
        variant = "inline",
        size = "md",
        classes,
        children,
        ...buttonProps
    } = props;

    const className = buttonClasses(variant, size, classes);

    if (!isValidUrl(url)) {
        return (
            <button {...buttonProps} className={className}>
                {children}
            </button>
        );
    }

    const newTabProps = newTab
        ? { rel: "noopener noreferrer", target: "_blank" }
        : {};

    return (
        <Link className={className} href={url} {...newTabProps}>
            {children}
        </Link>
    );
};
