import { Wrap } from "@/components/site/Block";
import type { CarouselBlock as CarouselBlockProps } from "@/payload-types";
import React from "react";
import { CarouselBlockClient } from "./CarouselBlockClient";

/** Reviews ("Sportlab page blocks"): eyebrow and title, a link and the arrows on the right, then the review cards. */
export const CarouselBlock: React.FC<
    CarouselBlockProps & { panel?: boolean }
> = ({ panel, ...props }) => {
    return (
        <Wrap panel={panel}>
            <CarouselBlockClient {...props} />
        </Wrap>
    );
};
