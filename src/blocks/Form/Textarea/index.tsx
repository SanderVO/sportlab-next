import { Label } from "@/components/ui/Label";
import type { TextField } from "@payloadcms/plugin-form-builder/types";
import React from "react";
import type {
    FieldErrorsImpl,
    FieldValues,
    UseFormRegister,
} from "react-hook-form";
import { textareaClass } from "../controlClasses";
import { Error } from "../Error";
import { Width } from "../Width";

export const Textarea: React.FC<
    TextField & {
        label: string;
        errors: Partial<FieldErrorsImpl>;
        register: UseFormRegister<FieldValues>;
        rows?: number;
    }
> = ({
    name,
    defaultValue,
    errors,
    label,
    register,
    required,
    rows = 3,
    width,
}) => {
    return (
        <Width width={width}>
            <Label htmlFor={name}>
                {label}
                {!required && (
                    <span className="font-normal text-tone-muted">
                        {" "}(optioneel)
                    </span>
                )}
            </Label>

            <textarea
                id={name}
                defaultValue={defaultValue ?? ""}
                rows={rows}
                aria-invalid={!!errors[name]}
                aria-required={required || undefined}
                className={textareaClass}
                {...register(name, { required })}
            />

            {errors[name] && <Error name={name} />}
        </Width>
    );
};
