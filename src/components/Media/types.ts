import type { StaticImageData } from "next/image";
import type { ElementType, Ref } from "react";

import type { Media as MediaType } from "@/payload-types";

export interface Props {
    alt?: string;
    className?: string;
    fill?: boolean; // for NextImage only
    htmlElement?: ElementType | null;
    pictureClassName?: string;
    imgClassName?: string;
    imgWidth?: number; // for NextImage only
    imgHeight?: number; // for NextImage only
    onClick?: () => void;
    onLoad?: () => void;
    loading?: "lazy" | "eager"; // for NextImage only
    priority?: boolean; // for NextImage only
    ref?: Ref<HTMLImageElement | HTMLVideoElement | null>;
    resource?: MediaType | string | number | null; // for Payload media
    size?: string; // for NextImage only
    src?: StaticImageData; // for static media
    videoClassName?: string;
    /**
     * Video only: show the 44px pause/play button (.hp-video-toggle) with
     * these position classes. Without it there is no button.
     */
    videoToggleClassName?: string;
}
