"use client";

import { TvClock } from "@/components/TvClock/TvClock";
import { getTvKey, isTvBackKey } from "@/utilities/tvKeys";
import { cn } from "@/utilities/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    type ReactNode,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import { useTimerTones } from "../[lessonId]/useTimerTones";

type Phase = "setup" | "running" | "paused" | "finished";
type Mode = "countdown" | "amrap" | "emom" | "rounds";

const MODES: { value: Mode; label: string }[] = [
    { value: "countdown", label: "Timer" },
    { value: "amrap", label: "AMRAP" },
    { value: "emom", label: "EMOM" },
    { value: "rounds", label: "Rondes" },
];

const DEFAULT_MINUTES = 10;
const MAX_MINUTES = 99;
const DEFAULT_ROUNDS = 5;
const DEFAULT_EMOM_ROUNDS = 10;
const MAX_ROUNDS = 99;
const DEFAULT_INTERVAL_SECONDS = 60;
const MIN_INTERVAL_SECONDS = 15;
const MAX_INTERVAL_SECONDS = 600;
const FINAL_STRETCH_SECONDS = 10;
const DEFAULT_LEAD_IN_SECONDS = 10;
const MIN_LEAD_IN_SECONDS = 5;
const MAX_LEAD_IN_SECONDS = 60;

const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);

const plural = (count: number, one: string, many: string) =>
    `${count} ${count === 1 ? one : many}`;

const focusRing =
    "outline-none focus-visible:outline-solid focus-visible:outline-[6px] focus-visible:outline-offset-[6px] focus-visible:outline-focus-ring";
const buttonBase =
    "inline-flex h-24 cursor-pointer items-center justify-center whitespace-nowrap rounded-pill border-[3px] px-12 font-sans text-[34px] leading-none font-semibold disabled:cursor-default disabled:opacity-35";
const smallButton =
    "inline-flex h-[72px] cursor-pointer items-center rounded-pill border-[3px] px-[34px] font-sans text-[28px] leading-none font-semibold no-underline";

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

/**
 * A timer for single use: set on the screen itself, nothing is saved.
 * Timer: a plain countdown. AMRAP: count rounds within the time.
 * EMOM: a fixed number of rounds of one interval each. Rondes: a fixed number of
 * rounds, ticked off by hand, with an optional time cap (counts up without one).
 */
export function TvTimer() {
    const router = useRouter();
    const rootRef = useRef<HTMLElement | null>(null);
    const primaryRef = useRef<HTMLButtonElement | null>(null);
    const [mode, setMode] = useState<Mode>("countdown");
    const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
    const [seconds, setSeconds] = useState(0);
    const [targetRounds, setTargetRounds] = useState(DEFAULT_ROUNDS);
    const [emomRounds, setEmomRounds] = useState(DEFAULT_EMOM_ROUNDS);
    const [intervalSeconds, setIntervalSeconds] = useState(
        DEFAULT_INTERVAL_SECONDS,
    );
    const [leadInSeconds, setLeadInSeconds] = useState(
        DEFAULT_LEAD_IN_SECONDS,
    );
    const [phase, setPhase] = useState<Phase>("setup");
    const [elapsed, setElapsed] = useState(0);
    const [roundsDone, setRoundsDone] = useState(0);
    // Whether the last start had the lead-in, so "Opnieuw" repeats it
    const [withLeadIn, setWithLeadIn] = useState(false);
    // Elapsed time in ms, kept with its fraction so pausing never loses a partial second
    const elapsedMsRef = useRef(0);
    const { unlock, play } = useTimerTones();

    const isEmom = mode === "emom";
    const countsRounds = mode === "amrap" || mode === "rounds";
    const totalSeconds = isEmom
        ? emomRounds * intervalSeconds
        : minutes * 60 + seconds;
    // Rondes without a time cap count up until the last round is ticked off
    const capped = totalSeconds > 0;
    const running = phase === "running";
    const finished = phase === "finished";
    // The lead-in runs at negative elapsed time; the workout itself starts at 0
    const gettingReady = phase !== "setup" && elapsed < 0;
    const workElapsed = Math.max(elapsed, 0);
    const remaining = Math.max(totalSeconds - workElapsed, 0);

    // EMOM: the current round and the time left in it
    const emomIndex = Math.min(
        Math.floor(workElapsed / intervalSeconds),
        emomRounds - 1,
    );
    const emomUnit = intervalSeconds === 60 ? "Minuut" : "Ronde";

    const displaySeconds = gettingReady
        ? -elapsed
        : isEmom
          ? Math.min(
                intervalSeconds - (workElapsed % intervalSeconds),
                remaining,
            )
          : capped
            ? remaining
            : workElapsed;

    // Final 10 seconds: the bar goes fully sand. No flashing, no orange.
    const finalStretch =
        phase !== "setup" && capped && remaining <= FINAL_STRETCH_SECONDS;
    // While running the bar aims one second ahead, so the 1s linear transition
    // arrives exactly when the display ticks over.
    const ahead = running ? 1 : 0;
    const barPercent = gettingReady
        ? 0
        : finalStretch
          ? 100
          : isEmom
            ? phase === "setup"
                ? 0
                : (Math.min(
                      (workElapsed % intervalSeconds) + ahead,
                      intervalSeconds,
                  ) /
                      intervalSeconds) *
                  100
            : capped
              ? (Math.min(workElapsed + ahead, totalSeconds) / totalSeconds) *
                100
              : (Math.min(roundsDone, targetRounds) / targetRounds) * 100;
    // A new EMOM round restarts the bar: jump back instead of sliding backwards
    const [bar, setBar] = useState({ percent: barPercent, jumps: false });
    if (bar.percent !== barPercent) {
        setBar({ percent: barPercent, jumps: barPercent < bar.percent });
    }

    const changeMinutes = (step: number) =>
        setMinutes((current) => clamp(current + step, 0, MAX_MINUTES));
    const changeSeconds = (step: number) =>
        setSeconds((current) => (current + step + 60) % 60);
    const changeTargetRounds = (step: number) =>
        setTargetRounds((current) => clamp(current + step, 1, MAX_ROUNDS));
    const changeEmomRounds = (step: number) =>
        setEmomRounds((current) => clamp(current + step, 1, MAX_ROUNDS));
    const changeInterval = (step: number) =>
        setIntervalSeconds((current) =>
            clamp(current + step, MIN_INTERVAL_SECONDS, MAX_INTERVAL_SECONDS),
        );
    const changeLeadIn = (step: number) =>
        setLeadInSeconds((current) =>
            clamp(current + step, MIN_LEAD_IN_SECONDS, MAX_LEAD_IN_SECONDS),
        );

    const rewind = useCallback((startSecond = 0) => {
        elapsedMsRef.current = startSecond * 1000;
        setElapsed(startSecond);
        setRoundsDone(0);
    }, []);

    const backToSetup = useCallback(() => {
        rewind();
        setPhase("setup");
        primaryRef.current?.focus();
    }, [rewind]);

    const toggle = (leadIn = finished && withLeadIn) => {
        // Starting the timer is the user gesture that allows sound
        unlock();

        if (running) {
            setPhase("paused");
            return;
        }

        if (phase !== "paused") {
            // With the lead-in, "go" sounds when the lead-in reaches 0
            setWithLeadIn(leadIn);
            rewind(leadIn ? -leadInSeconds : 0);

            if (!leadIn) {
                play("go");
            }
        }

        setPhase("running");
    };

    const nextRound = () => {
        unlock();

        const done = roundsDone + 1;
        setRoundsDone(done);

        if (mode === "rounds" && done >= targetRounds) {
            play("finish");
            setPhase("finished");
        }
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
        const totalMs = capped ? totalSeconds * 1000 : Number.POSITIVE_INFINITY;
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
            } else if (second !== lastSecond && second < 0) {
                // Lead-in: ticks for its last 3 seconds
                if (second >= -3) {
                    play("countdown");
                }
            } else if (second !== lastSecond && second === 0) {
                // The lead-in is over: the workout starts
                play("go");
            } else if (second !== lastSecond) {
                // EMOM: "go" at the start of every round, ticks before each change.
                // Otherwise: ticks for the last 3 seconds of the time.
                const untilChange = isEmom
                    ? intervalSeconds - (second % intervalSeconds)
                    : totalSeconds - second;

                if (isEmom && second % intervalSeconds === 0) {
                    play("go");
                } else if (capped && untilChange <= 3) {
                    play("countdown");
                }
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
    }, [capped, intervalSeconds, isEmom, play, running, totalSeconds]);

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

    const setupSummary =
        mode === "amrap"
            ? "Zoveel mogelijk rondes"
            : mode === "emom"
              ? `${plural(emomRounds, "ronde", "rondes")} · totaal ${formatTime(totalSeconds)}`
              : mode === "rounds"
                ? `${plural(targetRounds, "ronde", "rondes")} · ${capped ? `max ${formatTime(totalSeconds)}` : "zonder tijdslimiet"}`
                : "";

    return (
        <main
            ref={rootRef}
            className="relative box-border grid h-[1080px] grid-rows-[1fr_auto_1fr] px-tv-safe-x py-tv-safe-y text-white"
        >
            <div className="flex flex-col justify-between pb-space-32">
                <header className="flex h-[72px] items-center justify-between">
                    <span className="font-label text-[32px] leading-none font-extrabold tracking-[0.25em] uppercase">
                        Sportlab
                    </span>
                    <span className="flex items-center gap-tv-gap">
                        {!running ? (
                            <Link
                                href="/tv"
                                className={cn(
                                    smallButton,
                                    "border-white text-white",
                                    focusRing,
                                )}
                            >
                                ← Terug naar overzicht
                            </Link>
                        ) : null}
                        <TvClock />
                    </span>
                </header>

                {phase === "setup" ? (
                    // Segmented control, like the site's language switch: one track, the
                    // chosen option filled sand. It must not look like a row of buttons.
                    <div
                        role="group"
                        aria-label="Soort timer"
                        className="flex items-center gap-space-8 self-center rounded-pill border-[3px] border-line-tv p-space-8"
                    >
                        {MODES.map((option) => {
                            const selected = option.value === mode;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => setMode(option.value)}
                                    className={cn(
                                        "inline-flex h-[72px] min-w-[200px] cursor-pointer items-center justify-center rounded-pill px-[34px] font-sans text-[28px] leading-none font-semibold",
                                        selected
                                            ? "bg-sand text-ink"
                                            : "bg-transparent text-text-on-panel-muted",
                                        focusRing,
                                    )}
                                >
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>
                ) : isEmom ? (
                    <div className="flex items-baseline justify-center gap-tv-gap">
                        <span className="type-tv-heading">
                            {emomUnit} {emomIndex + 1} / {emomRounds}
                        </span>
                        <span className="type-tv-body text-text-on-panel-muted">
                            Totaal {formatTime(workElapsed)} /{" "}
                            {formatTime(totalSeconds)}
                        </span>
                    </div>
                ) : countsRounds ? (
                    <div className="flex items-center justify-center gap-space-28">
                        <div
                            className="flex size-36 flex-none flex-col items-center justify-center rounded-[36px] bg-orange-300 font-display text-[84px] leading-[0.9] text-ink"
                            aria-hidden="true"
                        >
                            {mode === "rounds"
                                ? Math.min(roundsDone + 1, targetRounds)
                                : roundsDone}
                            <span className="mt-[6px] font-label text-2xl leading-none font-extrabold tracking-[0.2em]">
                                RONDE
                            </span>
                        </div>
                        <span className="type-tv-heading" role="status">
                            {mode === "rounds"
                                ? roundsDone >= targetRounds
                                    ? `${plural(targetRounds, "ronde", "rondes")} klaar`
                                    : `Ronde ${roundsDone + 1} / ${targetRounds}`
                                : `${plural(roundsDone, "ronde", "rondes")} klaar`}
                        </span>
                    </div>
                ) : null}
            </div>

            <section
                className="flex w-[960px] flex-col items-center gap-space-32 justify-self-center"
                aria-label="Timer"
            >
                {/* Fixed height: the timer stays put when the label changes */}
                <div
                    className="type-tv-block-title h-[1em] text-sand"
                    role="status"
                >
                    {finished
                        ? "Klaar"
                        : phase === "paused"
                          ? "Gepauzeerd"
                          : phase === "setup"
                            ? setupSummary
                            : gettingReady
                              ? "Maak je klaar"
                              : ""}
                </div>
                <div
                    className="type-tv-timer flex"
                    role="timer"
                    aria-label={formatTime(displaySeconds)}
                >
                    {/* Anton has no tabular figures: fixed-width digits keep the time from shifting */}
                    {Array.from(formatTime(displaySeconds), (char, index) => (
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
                            transition:
                                running && !bar.jumps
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
                        {mode === "emom" ? (
                            <>
                                <Stepper
                                    label="Rondes"
                                    unit={["ronde", "rondes"]}
                                    value={String(emomRounds)}
                                    step={1}
                                    onStep={changeEmomRounds}
                                />
                                <Stepper
                                    label="Interval"
                                    unit={["seconde", "seconden"]}
                                    value={formatTime(intervalSeconds)}
                                    step={15}
                                    onStep={changeInterval}
                                />
                            </>
                        ) : (
                            <>
                                {mode === "rounds" ? (
                                    <Stepper
                                        label="Rondes"
                                        unit={["ronde", "rondes"]}
                                        value={String(targetRounds)}
                                        step={1}
                                        onStep={changeTargetRounds}
                                    />
                                ) : null}
                                <Stepper
                                    label="Minuten"
                                    unit={["minuut", "minuten"]}
                                    value={String(minutes)}
                                    step={1}
                                    onStep={changeMinutes}
                                />
                                <Stepper
                                    label="Seconden"
                                    unit={["seconde", "seconden"]}
                                    value={String(seconds).padStart(2, "0")}
                                    step={5}
                                    onStep={changeSeconds}
                                />
                            </>
                        )}
                    </div>
                ) : null}
                <div className="flex items-center gap-space-28">
                    <button
                        ref={primaryRef}
                        type="button"
                        data-tv-primary
                        disabled={totalSeconds === 0 && mode !== "rounds"}
                        onClick={() => toggle()}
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
                    {phase === "setup" ? (
                        <Stepper
                            label="Aftellen"
                            unit={["seconde", "seconden"]}
                            step={5}
                            onStep={changeLeadIn}
                        >
                            <button
                                type="button"
                                disabled={
                                    totalSeconds === 0 && mode !== "rounds"
                                }
                                onClick={() => toggle(true)}
                                className={cn(
                                    buttonBase,
                                    "border-white bg-transparent text-white",
                                    focusRing,
                                )}
                            >
                                Start met {leadInSeconds} seconden aftellen
                            </button>
                        </Stepper>
                    ) : null}
                    {countsRounds &&
                    !gettingReady &&
                    (running || phase === "paused") ? (
                        <button
                            type="button"
                            onClick={nextRound}
                            className={cn(
                                buttonBase,
                                "border-white bg-transparent text-white",
                                focusRing,
                            )}
                        >
                            +1 Ronde
                        </button>
                    ) : null}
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
                            Timer aanpassen
                        </button>
                    ) : null}
                </div>
            </div>
        </main>
    );
}

/**
 * "−  10 MINUTEN  +": the value sits between two filled round buttons, so a setting
 * doesn't read as a row of actions. Holding OK repeats the step. With children,
 * they take the value's place (the button already shows its own value).
 */
function Stepper({
    label,
    unit,
    value,
    step,
    onStep,
    children,
}: {
    label: string;
    /** For the screen reader: [singular, plural], e.g. ["minuut", "minuten"] */
    unit: [string, string];
    value?: string;
    step: number;
    onStep: (step: number) => void;
    children?: ReactNode;
}) {
    const renderStep = (sign: -1 | 1) => (
        <button
            type="button"
            onClick={() => onStep(sign * step)}
            aria-label={`${label}: ${plural(step, ...unit)} ${sign < 0 ? "eraf" : "erbij"}`}
            className={cn(
                // Sand is 9.6:1 or more against every TV background (ink and the glows)
                "inline-flex size-24 flex-none cursor-pointer items-center justify-center rounded-pill bg-sand text-ink",
                focusRing,
            )}
        >
            {/* Drawn, not typed: Anton's + and − sit off-centre in the circle */}
            <svg
                viewBox="0 0 40 40"
                className="size-10"
                fill="currentColor"
                aria-hidden="true"
            >
                <rect x="0" y="17" width="40" height="6" rx="3" />
                {sign > 0 ? (
                    <rect x="17" y="0" width="6" height="40" rx="3" />
                ) : null}
            </svg>
        </button>
    );

    return (
        <div
            role="group"
            aria-label={label}
            className="flex items-center gap-space-16"
        >
            {renderStep(-1)}
            {children ?? (
                <div className="flex w-[200px] flex-col items-center gap-space-8">
                    <span
                        className="type-tv-block-title text-white"
                        aria-live="polite"
                    >
                        {value}
                    </span>
                    <span className="type-tv-label text-text-on-panel-muted uppercase">
                        {label}
                    </span>
                </div>
            )}
            {renderStep(1)}
        </div>
    );
}
