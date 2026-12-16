import type { Metadata } from "next";
import { TvTimer } from "./TvTimer";

export const metadata: Metadata = {
    title: "Timer",
};

export default function TvTimerPage() {
    return <TvTimer />;
}
