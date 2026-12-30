import { languageOf, message } from "@/utilities/messages";
import { APIError, type CollectionBeforeChangeHook } from "payload";
import { isOccupyingStatus, toId } from "../waitlist";

/**
 * A coach can't take part in a lesson they give: no spot and no place on the waitlist. For
 * everyone, so also when an admin or another coach adds them. An enrollment from before they
 * became the coach stays as it is and can still be cancelled or corrected.
 */
export const enforceNotOwnLesson: CollectionBeforeChangeHook = async ({
    data,
    originalDoc,
    req,
}) => {
    const status: string = data.status ?? originalDoc?.status ?? "assigned";
    const userId = toId(data.user ?? originalDoc?.user);
    const lessonId = toId(data.lesson ?? originalDoc?.lesson);

    if (status === "cancelled" || !userId || !lessonId) return data;

    const isUnchanged =
        userId === toId(originalDoc?.user) &&
        lessonId === toId(originalDoc?.lesson) &&
        (status === originalDoc?.status ||
            (isOccupyingStatus(status) &&
                isOccupyingStatus(originalDoc?.status)));

    if (isUnchanged) return data;

    const lesson = await req.payload.findByID({
        collection: "lessons",
        id: lessonId,
        depth: 0,
        select: { coaches: true },
        overrideAccess: true,
        req,
    });

    if (lesson.coaches?.some((coach) => toId(coach) === userId)) {
        throw new APIError(
            message(languageOf(req.user, req.headers), "ownLesson"),
            400,
            undefined,
            true,
        );
    }

    return data;
};
