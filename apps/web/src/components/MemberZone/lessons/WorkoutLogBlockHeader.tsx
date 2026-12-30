export function WorkoutLogBlockHeader({
    eyebrow,
    name,
    description,
    timeLabel,
}: {
    eyebrow: string;
    name: string;
    description: string | null;
    timeLabel: string | null;
}) {
    return (
        <div className="flex flex-col gap-space-8">
            <div className="flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                    <p className="m-0 mb-1 type-eyebrow text-text-eyebrow uppercase">
                        {eyebrow}
                    </p>
                    <h3 className="m-0 type-app-notice-title text-text-strong">
                        {name}
                    </h3>
                </div>
                {timeLabel && (
                    <span className="flex-none type-app-meta text-text-muted">
                        {timeLabel}
                    </span>
                )}
            </div>
            {description && (
                <p className="m-0 type-app-meta text-text-muted">
                    {description}
                </p>
            )}
        </div>
    );
}
