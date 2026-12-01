import { Label } from "@/components/ui/Label";
import type { CheckboxField } from "@payloadcms/plugin-form-builder/types";
import React from "react";
import type {
    FieldErrorsImpl,
    FieldValues,
    UseFormRegister,
} from "react-hook-form";
import { Error } from "../Error";
import { Width } from "../Width";

export const Checkbox: React.FC<
    CheckboxField & {
        label: string;
        errors: Partial<FieldErrorsImpl>;
        register: UseFormRegister<FieldValues>;
    }
> = ({ name, defaultValue, errors, label, register, required, width }) => {
    return (
        <Width width={width}>
            <div className="flex min-h-11 items-start gap-space-16">
                <input
                    type="checkbox"
                    id={name}
                    defaultChecked={!!defaultValue}
                    aria-invalid={!!errors[name]}
                aria-required={required || undefined}
                    className="mt-px size-[22px] flex-none cursor-pointer accent-tone-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                    {...register(name, { required })}
                />

                <Label htmlFor={name} className="type-b-small mb-0 cursor-pointer text-tone-body">
                    {label}
                    {!required && (
                        <span className="text-tone-muted"> (optioneel)</span>
                    )}
                </Label>
            </div>

            {errors[name] && <Error name={name} />}
        </Width>
    );
};
