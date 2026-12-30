/** A small `sand` box inside a card (`.app-credit-out`): a title and one line. Sand in both themes. */
export function InlineNotice({ title, body }: { title: string; body: string }) {
    return (
        <div
            data-theme="light"
            className="flex flex-col gap-0.5 rounded-chip bg-sand px-3.5 py-3"
        >
            <p className="m-0 type-button text-ink">{title}</p>
            <p className="m-0 type-app-meta text-text-body">{body}</p>
        </div>
    );
}
