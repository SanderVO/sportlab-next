"use client";

import type { EventSignupStatus } from "@/utilities/eventSignup";
import { getClientSideURL } from "@/utilities/getURL";
import type React from "react";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

type EventSignupContextValue = {
    eventId: number;
    signupEnabled: boolean;
    status: EventSignupStatus | null;
    isLoading: boolean;
    hasError: boolean;
    refetch: () => Promise<EventSignupStatus | null>;
};

const EventSignupContext = createContext<EventSignupContextValue | null>(null);

export function EventSignupProvider({
    eventId,
    signupEnabled,
    children,
}: {
    eventId: number;
    signupEnabled: boolean;
    children: React.ReactNode;
}) {
    const [status, setStatus] = useState<EventSignupStatus | null>(null);
    const [isLoading, setIsLoading] = useState(signupEnabled);
    const [hasError, setHasError] = useState(false);
    const requestId = useRef(0);

    const requestStatus = useCallback(async () => {
        const response = await fetch(
            `${getClientSideURL()}/api/event-signup/${eventId}`,
            { cache: "no-store" },
        );

        if (!response.ok) {
            throw new Error(`Request failed with ${response.status}`);
        }

        return (await response.json()) as EventSignupStatus;
    }, [eventId]);

    const refetch = useCallback(async (): Promise<EventSignupStatus | null> => {
        if (!signupEnabled) return null;

        const current = ++requestId.current;
        setIsLoading(true);
        setHasError(false);

        try {
            const data = await requestStatus();

            if (requestId.current !== current) return null;

            setStatus(data);
            setIsLoading(false);
            return data;
        } catch {
            if (requestId.current !== current) return null;

            setStatus(null);
            setHasError(true);
            setIsLoading(false);
            return null;
        }
    }, [requestStatus, signupEnabled]);

    useEffect(() => {
        if (!signupEnabled) return;

        const current = ++requestId.current;
        let active = true;

        requestStatus()
            .then((data) => {
                if (!active || requestId.current !== current) return;

                setStatus(data);
                setIsLoading(false);
            })
            .catch(() => {
                if (!active || requestId.current !== current) return;

                setStatus(null);
                setHasError(true);
                setIsLoading(false);
            });

        return () => {
            active = false;
        };
    }, [requestStatus, signupEnabled]);

    const value = useMemo<EventSignupContextValue>(
        () => ({
            eventId,
            signupEnabled,
            status,
            isLoading,
            hasError,
            refetch,
        }),
        [eventId, signupEnabled, status, isLoading, hasError, refetch],
    );

    return (
        <EventSignupContext.Provider value={value}>
            {children}
        </EventSignupContext.Provider>
    );
}

export function useEventSignup(): EventSignupContextValue {
    const context = useContext(EventSignupContext);

    if (!context) {
        throw new Error(
            "useEventSignup must be used within an EventSignupProvider",
        );
    }

    return context;
}
