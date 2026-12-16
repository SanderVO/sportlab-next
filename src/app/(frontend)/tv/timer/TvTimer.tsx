"use client";

import { TvClock } from "@/components/TvClock/TvClock";
import { getTvKey, isTvBackKey } from "@/utilities/tvKeys";
import { cn } from "@/utilities/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTimerTones } from "../[lessonId]/useTimerTones";

type Phase = "setup" | "running" | "paused" | "finished";

const DEFAULT_MINUTES = 10;
const MAX_MINUTES = 99;
const FINAL_STRETCH_SECONDS = 10;

const focusRing =
    "outline-none focus-visible:outline-solid focus-visible:outline-[6px] focus-visible:outline-offset-[6px] focus-visible:outline-focus-ring";
const buttonBase =
    "inline-flex h-24 cursor-pointer items-center justify-center whitespace-nowrap rounded-pill border-[3px] px-12 font-sans text-[34px] leading-none font-semibold disabled:cursor-default disabled:opacity-35";

function formatTime(totalSeconds: number) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Remote: moves focus to the closest button in the direction of the arrow. */
function moveFocus(root: HTMLElement, key: string) {
    const active = document.activeElement as HTMLElement | null;

    if (!active || !root.contains(active)) {
        root.querySelector<HTMLElement>("[data-tv-primary]")?.focus();
        return;
    }

    const horizontal = key === "ArrowLeft" || key === "ArrowRight";
    const sign = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;
    const from = active.getBoundingClientRect();
    let best: HTMLElement | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    root.querySelectorAll<HTMLElement>(
        "a[href], button:not(:disabled)",
    ).forEach((element) => {
        const to = element.getBoundingClientRect();
        const dx = to.left + to.width / 2 - (from.left + from.width / 2);
        const dy = to.top + to.height / 2 - (from.top + from.height / 2);
        const sameRow = Math.abs(dy) < from.height / 2;

        if (
            element === active ||
            sameRow !== horizontal ||
            (horizontal ? dx : dy) * sign <= 0
        ) {
            return;
        }

        // Nearest row first, then the nearest button in that row
        const score = Math.abs(dy) * 10 + Math.abs(dx);

        if (score < bestScore) {
            bestScore = score;
            best = element;
        }
    });

    (best as HTMLElement | null)?.focus();
}

/** One countdown for single use: set on the screen itself, nothing is saved. */
export function TvTimer() {
    const router = useRouter();
    const rootRef = useRef<HTMLElement | null>(null);
    const primaryRef = useRef<HTMLButtonElement | null>(null);
    const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
    const [seconds, setSeconds] = useState(0);
    const [phase, setPhase] = useState<Phase>("setup");
    const [elapsed, setElapsed] = useState(0);
    // Elapsed time in ms, kept with its fraction so pausing never loses a partial second
    const elapsedMsRef = useRef(0);
    const { unlock, play } = useTimerTones();

    const totalSeconds = minutes * 60 + seconds;
    const remaining = Math.max(totalSeconds - elapsed, 0);
    const running = phase === "running";
    const finished = phase === "finished";
    // Final 10 seconds: the bar goes fully sand. No flashing, no orange.
    const finalStretch =
        phase !== "setup" && remaining <= FINAL_STRETCH_SECONDS;
    // While running the bar aims one second ahead, so the 1s linear transition
    // arrives exactly when the display ticks over.
    const barSeconds = Math.min(elapsed + (running ? 1 : 0), totalSeconds);
    const barPercent = finalStretch
        ? 100
        : totalSeconds > 0
          ? (barSeconds / totalSeconds) * 100
          : 0;

    const changeMinutes = (step: number) =>
        setMinutes((current) =>
            Math.min(Math.max(current + step, 0), MAX_MINUTES),
        );
    const changeSeconds = (step: number) =>
        setSeconds((current) => (current + step + 60) % 60);

    const rewind = useCallback(() => {
        elapsedMsRef.current = 0;
        setElapsed(0);
    }, []);

    const backToSetup = useCallback(() => {
        rewind();
        setPhase("setup");
        primaryRef.current?.focus();
    }, [rewind]);

    const toggle = () => {
        // Starting the timer is the user gesture that allows sound
        unlock();

        if (running) {
            setPhase("paused");
            return;
        }

        if (phase !== "paused") {
            rewind();
            play("go");
        }

        setPhase("running");
    };

    useEffect(() => {
        primaryRef.current?.focus();
    }, []);

    useEffect(() => {
        if (!running) {
            return;
        }

        // performance.now() is monotonic: unlike Date.now() it doesn't jump when the TV
        // syncs its clock. Based on a timestamp so throttled/background tabs don't drift.
        const startedAt = performance.now() - elapsedMsRef.current;
        const totalMs = totalSeconds * 1000;
        let lastSecond = Math.floor(elapsedMsRef.current / 1000);

        const interval = setInterval(() => {
            const ms = Math.min(performance.now() - startedAt, totalMs);
            const second = Math.floor(ms / 1000);

            elapsedMsRef.current = ms;
            setElapsed(second);

            if (ms >= totalMs) {
                play("finish");
                setPhase("finished");
                clearInterval(interval);
            } else if (second !== lastSecond && totalSeconds - second <= 3) {
                play("countdown");
            }

            lastSecond = second;
        }, 100);

        return () => {
            clearInterval(interval);
            // Keep the exact position when pausing
            elapsedMsRef.current = Math.min(
                performance.now() - startedAt,
                totalMs,
            );
        };
    }, [play, running, totalSeconds]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            const key = getTvKey(event);

            if (isTvBackKey(event)) {
                // Back takes one step at a time, so a running timer is never lost by accident
                event.preventDefault();

                if (event.repeat) {
                    return;
                }

                if (phase === "running") {
                    setPhase("paused");
                } else if (phase === "setup") {
                    router.push("/tv");
                } else {
                    backToSetup();
                }
            } else if (key.startsWith("Arrow") && rootRef.current) {
                event.preventDefault();
                moveFocus(rootRef.current, key);
            } else if (
                key === "Enter" &&
                event.repeat &&
                document.activeElement === primaryRef.current
            ) {
                // Holding OK repeats the time steps, but must not flicker start / pause
                event.preventDefault();
            }
        };

        window.addEventListener("keydown", onKeyDown);

        return () => window.removeEventListener("keydown", onKeyDown);
    }, [backToSetup, phase, router]);

    return (
        <main
            ref={rootRef}
            className="relative box-border grid h-[1080px] grid-rows-[1fr_auto_1fr] px-tv-safe-x py-tv-safe-y text-white"
        >
            <header className="flex h-[72px] items-center justify-between">
                <span className="font-label text-[32px] leading-none font-extrabold tracking-[0.25em] uppercase">
                    Sportlab
                </span>
                <span className="flex items-center gap-tv-gap">
                    {!running ? (
                        <Link
                            href="/tv"
                            className={cn(
                                "inline-flex h-[72px] items-center rounded-pill border-[3px] border-white px-[34px] font-sans text-[28px] leading-none font-semibold text-white no-underline",
                                focusRing,
                            )}
                        >
                            ← Terug naar overzicht
                        </Link>
                    ) : null}
                    <TvClock />
                </span>
            </header>

            <section
                className="flex w-[960px] flex-col items-center gap-space-32 justify-self-center"
                aria-label="Timer"
            >
                {/* Fixed height: the timer stays put when the label changes */}
                <div
                    className="type-tv-label h-space-32 text-sand uppercase"
                    role="status"
                >
                    {finished
                        ? "Klaar"
                        : phase === "paused"
                          ? "Gepauzeerd"
                          : ""}
                </div>
                <div
                    className="type-tv-timer flex"
                    role="timer"
                    aria-label={formatTime(remaining)}
                >
                    {/* Anton has no tabular figures: fixed-width digits keep the time from shifting */}
                    {Array.from(formatTime(remaining), (char, index) => (
                        <span
                            key={index}
                            aria-hidden="true"
                            className={cn(
                                "text-center",
                                char !== ":" && "w-[0.5em]",
                            )}
                        >
                            {char}
                        </span>
                    ))}
                </div>
                <div
                    className="h-5 w-full overflow-hidden rounded-pill bg-line-tv"
                    aria-hidden="true"
                >
                    <div
                        className={cn(
                            "h-full rounded-pill",
                            finalStretch
                                ? "bg-sand"
                                : "bg-linear-to-r from-orange-700 to-orange-300",
                        )}
                        style={{
                            // translate3d + will-change keep the bar on the GPU compositor
                            transform: `translate3d(${barPercent - 100}%, 0, 0)`,
                            transition: running
                                ? "transform 1000ms linear"
                                : "none",
                            willChange: "transform",
                        }}
                    />
                </div>
            </section>

            <div className="flex flex-col items-center justify-end gap-space-28">
                {phase === "setup" ? (
                    <div className="flex items-center gap-space-80">
                        <Stepper
                            label="Minuten"
                            steps={[-5, -1, 1, 5]}
                            onStep={changeMinutes}
                        />
                        <Stepper
                            label="Seconden"
                            steps={[-5, 5]}
                            onStep={changeSeconds}
                        />
                    </div>
                ) : null}
                <div className="flex items-center gap-space-28">
                    <button
                        ref={primaryRef}
                        type="button"
                        data-tv-primary
                        disabled={totalSeconds === 0}
                        onClick={toggle}
                        className={cn(
                            buttonBase,
                            "border-transparent bg-cta text-on-cta",
                            focusRing,
                        )}
                    >
                        {running
                            ? "Pauze"
                            : phase === "paused"
                              ? "Hervat"
                              : finished
                                ? "Opnieuw"
                                : "Start"}
                    </button>
                    {phase === "paused" || finished ? (
                        <button
                            type="button"
                            onClick={backToSetup}
                            className={cn(
                                buttonBase,
                                "border-white bg-transparent text-white",
                                focusRing,
                            )}
                        >
                            Tijd aanpassen
                        </button>
                    ) : null}
                </div>
            </div>
        </main>
    );
}

/** "−5 −1 Minuten +1 +5" */
function Stepper({
    label,
    steps,
    onStep,
}: {
    label: string;
    steps: number[];
    onStep: (step: number) => void;
}) {
    const renderStep = (step: number) => (
        <button
            key={step}
            type="button"
            onClick={() => onStep(step)}
            aria-label={`${Math.abs(step)} ${label.toLowerCase()} ${step < 0 ? "eraf" : "erbij"}`}
            className={cn(
                "type-tv-block-title inline-flex size-24 cursor-pointer items-center justify-center rounded-pill border-[3px] border-white bg-transparent text-white",
                focusRing,
            )}
        >
            {step < 0 ? "−" : "+"}
            {Math.abs(step)}
        </button>
    );

    return (
        <div
            role="group"
            aria-label={label}
            className="flex items-center gap-space-24"
        >
            {steps.filter((step) => step < 0).map(renderStep)}
            <span className="type-tv-label w-[200px] text-center text-text-on-panel-muted uppercase">
                {label}
            </span>
            {steps.filter((step) => step > 0).map(renderStep)}
        </div>
    );
}
