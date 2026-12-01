import { Label } from "@/components/ui/Label";
import type { SelectField } from "@payloadcms/plugin-form-builder/types";
import React from "react";
import type { Control, FieldErrorsImpl } from "react-hook-form";
import { Controller } from "react-hook-form";
import { controlClass } from "../controlClasses";
import { Error } from "../Error";
import { Width } from "../Width";

export const Select: React.FC<
    SelectField & {
        label: string;
        control: Control;
        errors: Partial<FieldErrorsImpl>;
    }
> = ({
    name,
    control,
    errors,
    label,
    options,
    required,
    width,
    defaultValue,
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

            <Controller
                name={name}
                control={control}
                defaultValue={defaultValue ?? ""}
                rules={{ required }}
                render={({ field }) => (
                    <select
                        id={name}
                        value={field.value ?? ""}
                        onChange={(e) => field.onChange(e.target.value)}
                        aria-invalid={!!errors[name]}
                        aria-required={required || undefined}
                        className={controlClass}
                    >
                        <option value="" disabled>
                            {label}
                        </option>

                        {options.map(({ label, value }) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                )}
            />

            {errors[name] && <Error name={name} />}
        </Width>
    );
};
