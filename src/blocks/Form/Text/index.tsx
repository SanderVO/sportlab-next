import { Label } from "@/components/ui/Label";
import type { TextField } from "@payloadcms/plugin-form-builder/types";
import React from "react";
import type {
    FieldErrorsImpl,
    FieldValues,
    UseFormRegister,
} from "react-hook-form";
import { controlClass } from "../controlClasses";
import { Error } from "../Error";
import { Width } from "../Width";

export const Text: React.FC<
    TextField & {
        label: string;
        errors: Partial<FieldErrorsImpl>;
        register: UseFormRegister<FieldValues>;
    }
> = ({ name, defaultValue, errors, label, register, required, width }) => {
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

            <input
                type="text"
                id={name}
                defaultValue={defaultValue ?? ""}
                aria-invalid={!!errors[name]}
                aria-required={required || undefined}
                className={controlClass}
                {...register(name, { required })}
            />

            {errors[name] && <Error name={name} />}
        </Width>
    );
};
