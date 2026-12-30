import type { MemberWorkout } from "@/memberZone/workout";
import { WorkoutLogInteractive } from "./WorkoutLogInteractive";
import { WorkoutLogReadOnly } from "./WorkoutLogReadOnly";

/** WorkoutLog: read beforehand, tick off and fill in from the start of the lesson. */
export function WorkoutLog({
    lessonId,
    workout,
}: {
    lessonId: number;
    workout: MemberWorkout;
}) {
    if (workout.canLog) {
        return <WorkoutLogInteractive lessonId={lessonId} workout={workout} />;
    }

    return <WorkoutLogReadOnly workout={workout} />;
}
