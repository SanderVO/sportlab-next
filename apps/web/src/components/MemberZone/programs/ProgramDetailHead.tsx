import { Check } from "lucide-react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import { memberEventPath } from "@/memberZone/paths";
import type { MemberProgramDetail } from "@/memberZone/programs";
import { ActionLine, DetailHead } from "../DetailHead";
import { FactList } from "../FactList";
import { RichText } from "../RichText";
import { StatusTag } from "../StatusTag";
import { linkClasses } from "../styles";

/** Members can't join by themselves: a coach enrolls them. */
function ProgramAction({ program }: { program: MemberProgramDetail }) {
    const t = useTranslations("programs");
    const format = useFormatter();
    const { participation } = program;

    if (program.isOver) return <ActionLine>{t("detail.past")}</ActionLine>;

    if (!participation) {
        return <ActionLine>{t("detail.askCoach")}</ActionLine>;
    }

    return (
        <>
            <StatusTag variant="ink" icon={Check} className="self-start">
                {t("detail.joined")}
            </StatusTag>
            <ActionLine>
                {participation.week === null
                    ? t("start", {
                          date: format.dateTime(new Date(program.startDate), {
                              day: "numeric",
                              month: "long",
                          }),
                      })
                    : t("weekBar", {
                          week: String(participation.week),
                          total: String(program.weeks),
                      })}
            </ActionLine>
        </>
    );
}

/** DetailHead for a program: photo with the title, the facts and whether the member takes part. */
export function ProgramDetailHead({
    program,
}: {
    program: MemberProgramDetail;
}) {
    const t = useTranslations("programs");
    const format = useFormatter();
    const { finalEvent, participation } = program;
    const dates = format.dateTimeRange(
        new Date(program.startDate),
        new Date(program.endDate),
        { day: "numeric", month: "long" },
    );

    return (
        <DetailHead
            image={program.image}
            wordmark={false}
            tag={t("tag", { count: program.weeks })}
            eyebrow={t("start", {
                date: format.dateTime(new Date(program.startDate), {
                    day: "numeric",
                    month: "long",
                }),
            })}
            title={program.title}
            action={<ProgramAction program={program} />}
        >
            {program.description && <RichText data={program.richDescription} />}
            <FactList
                items={[
                    { term: t("detail.dates"), value: dates },
                    {
                        term: t("detail.duration"),
                        value: t("detail.weeks", { count: program.weeks }),
                    },
                    {
                        term: t("lessonsFollowed"),
                        value:
                            participation && participation.lessons.total > 0
                                ? t("followedOf", {
                                      done: String(
                                          participation.lessons.followed,
                                      ),
                                      total: String(
                                          participation.lessons.total,
                                      ),
                                  })
                                : undefined,
                    },
                    {
                        term: t("finalEvent"),
                        value: finalEvent && (
                            <Link
                                href={memberEventPath(finalEvent.id)}
                                className={linkClasses("break-words")}
                            >
                                {`${finalEvent.title} · ${format.dateTime(
                                    new Date(finalEvent.startsAt),
                                    { day: "numeric", month: "long" },
                                )}`}
                            </Link>
                        ),
                    },
                ]}
            />
        </DetailHead>
    );
}
