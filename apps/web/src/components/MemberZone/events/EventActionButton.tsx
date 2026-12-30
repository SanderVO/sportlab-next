"use client";

import {
    joinEventWaitlist,
    leaveEventWaitlist,
    registerForEvent,
} from "@/actions/EventRegistrationActions";
import type { ActionResult } from "@/actions/lessonActionContext";
import { BookingButton, type BookingButtonProps } from "../BookingButton";

export type EventAction = "register" | "joinWaitlist" | "leaveWaitlist";

const actions: Record<EventAction, (eventId: number) => Promise<ActionResult>> =
    {
        // Also confirms a spot that was offered from the waitlist.
        register: registerForEvent,
        joinWaitlist: joinEventWaitlist,
        leaveWaitlist: leaveEventWaitlist,
    };

/** A sign-up button for an event. */
export function EventActionButton({
    action,
    eventId,
    ...props
}: BookingButtonProps & { action: EventAction; eventId: number }) {
    return <BookingButton {...props} action={() => actions[action](eventId)} />;
}
