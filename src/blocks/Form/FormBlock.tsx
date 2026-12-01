"use client";

import RichText from "@/components/RichText";
import { Button } from "@/components/ui/Button";
import { cn } from "@/utilities/ui";
import { TURNSTILE_HEADER } from "@/hooks/turnstileHeader";
import { getClientSideURL } from "@/utilities/getURL";
import type { Form as FormType } from "@payloadcms/plugin-form-builder/types";
import type { DefaultTypedEditorState } from "@payloadcms/richtext-lexical";
import { Turnstile } from "next-turnstile";
import { useRouter } from "next/navigation";
import React, { useCallback, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { fields } from "./fields";

const toSubmissionValue = (value: unknown): string => {
    if (value === undefined || value === null) return "";

    if (typeof value === "string") return value;

    if (typeof value === "number") {
        if (Number.isNaN(value)) return "";
        return String(value);
    }

    if (typeof value === "boolean") {
        return String(value);
    }

    if (Array.isArray(value)) {
        return value.map((item) => String(item)).join(", ");
    }

    if (value instanceof Date) {
        return value.toISOString();
    }

    return JSON.stringify(value);
};

export type FormBlockType = {
    blockName?: string;
    blockType?: "formBlock";
    enableIntro: boolean;
    form: FormType;
    introContent?: DefaultTypedEditorState;
};

export const FormBlock: React.FC<
    {
        id?: string;
    } & FormBlockType
> = (props) => {
    const {
        enableIntro,
        form: formFromProps,
        form: {
            id: formID,
            confirmationMessage,
            confirmationType,
            redirect,
            submitButtonLabel,
        } = {},
        introContent,
    } = props;

    const formMethods = useForm<Record<string, unknown>>({
        defaultValues: {},
    });
    const {
        control,
        formState: { errors },
        handleSubmit,
        register,
    } = formMethods;

    const [token, setToken] = useState<string>();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [hasSubmitted, setHasSubmitted] = useState<boolean>();
    const [error, setError] = useState<
        { message: string; status?: string } | undefined
    >();

    const router = useRouter();

    const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

    const onSubmit = useCallback(
        (data: Record<string, unknown>) => {
            let loadingTimerID: ReturnType<typeof setTimeout>;

            const submitForm = async () => {
                if (!token) return;

                setError(undefined);
                setIsSubmitting(true);

                const dataToSend = Object.entries(data).map(
                    ([name, value]) => ({
                        field: name,
                        value: toSubmissionValue(value),
                    }),
                );

                loadingTimerID = setTimeout(() => {
                    setIsLoading(true);
                }, 1000);

                try {
                    const req = await fetch(
                        `${getClientSideURL()}/api/form-submissions`,
                        {
                            body: JSON.stringify({
                                form: formID,
                                submissionData: dataToSend,
                            }),
                            headers: {
                                "Content-Type": "application/json",
                                [TURNSTILE_HEADER]: token,
                            },
                            method: "POST",
                        },
                    );

                    const res: {
                        errors: { message: string }[];
                        status: string;
                    } = await req.json();

                    clearTimeout(loadingTimerID);

                    if (req.status >= 400) {
                        setIsLoading(false);
                        setIsSubmitting(false);

                        setError({
                            message:
                                res.errors?.[0]?.message ||
                                "Internal Server Error",
                            status: res.status,
                        });

                        return;
                    }

                    setIsLoading(false);
                    setIsSubmitting(false);
                    setHasSubmitted(true);

                    if (confirmationType === "redirect" && redirect) {
                        const { url } = redirect;

                        const redirectUrl = url;

                        if (redirectUrl) router.push(redirectUrl);
                    }
                } catch (err) {
                    console.warn(err);

                    setIsLoading(false);
                    setIsSubmitting(false);

                    setError({
                        message: "Er ging wat fout bij het verzenden.",
                    });
                }
            };

            void submitForm();
        },
        [router, formID, redirect, confirmationType, token],
    );

    const intro = enableIntro && introContent && (
        <RichText
            data={introContent}
            enableGutter={false}
            enableProse={false}
            scale="column"
        />
    );

    // The form ("Sportlab page blocks"): the intro on the left, the form in
    // a card on the right (1 : 1.7), stacked on phones.
    return (
        <div
            className={cn(
                "grid w-full grid-cols-1 items-start gap-space-32",
                intro && "md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] md:gap-space-60",
            )}
        >
            {intro && <div className="flex flex-col gap-space-16">{intro}</div>}

            <FormProvider {...formMethods}>
                <div className="rounded-card bg-tone-card p-space-24 md:p-space-32">
                    {!isLoading &&
                        hasSubmitted &&
                        confirmationType === "message" && (
                            <div role="status">
                                <RichText
                                    data={confirmationMessage}
                                    enableGutter={false}
                                    enableProse={false}
                                    scale="column"
                                />
                            </div>
                        )}

                    {error && (
                        <div
                            role="alert"
                            className="type-b-meta mb-space-24 flex items-start gap-space-8 font-semibold text-tone-strong"
                        >
                            <b
                                aria-hidden="true"
                                className="inline-flex size-5 flex-none items-center justify-center rounded-full bg-tone-secondary text-xs text-tone-on-secondary"
                            >
                                !
                            </b>
                            <span>
                                Het versturen is niet gelukt.{" "}
                                <span className="font-normal">{`(${
                                    error.status || "500"
                                }: ${error.message || ""})`}</span>
                            </span>
                        </div>
                    )}

                    {!hasSubmitted && (
                        <form
                            id={formID}
                            onSubmit={handleSubmit(onSubmit)}
                            className="grid grid-cols-1 gap-space-16 md:grid-cols-2 md:gap-space-24"
                        >
                            {formFromProps?.fields?.map((field, index) => {
                                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                const Field: React.FC<any> =
                                    fields?.[
                                        field.blockType as keyof typeof fields
                                    ];

                                if (!Field) return null;

                                return (
                                    <Field
                                        key={index}
                                        form={formFromProps}
                                        {...field}
                                        required={
                                            "required" in field &&
                                            field.required === true
                                        }
                                        {...formMethods}
                                        control={control}
                                        errors={errors}
                                        register={register}
                                    />
                                );
                            })}

                            <div className="md:col-span-2">
                                <Turnstile
                                    siteKey={turnstileSiteKey}
                                    theme="light"
                                    sandbox={
                                        process.env.NODE_ENV === "development"
                                    }
                                    onVerify={setToken}
                                />
                            </div>

                            <div className="md:col-span-2">
                                <Button
                                    form={formID}
                                    type="submit"
                                    variant="cta"
                                    classes="w-full md:w-auto"
                                    disabled={!token || isSubmitting}
                                    aria-busy={isSubmitting}
                                >
                                    {isSubmitting
                                        ? "Verzenden..."
                                        : submitButtonLabel}
                                </Button>
                            </div>
                        </form>
                    )}
                </div>
            </FormProvider>
        </div>
    );
};
