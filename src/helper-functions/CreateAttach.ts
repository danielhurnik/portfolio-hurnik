import type { FormikProps } from "formik";

/** The subset of a Formik bag `createAttach` actually reads. */
export type AttachConfig<T> = Pick<FormikProps<T>, "handleChange" | "values" | "errors">;

export interface AttachProps {
	name: string;
	value?: unknown;
	error?: string;
	onChange: FormikProps<unknown>["handleChange"];
}

export type AttachFunc = (name: string) => AttachProps;

/**
 * Binds an input to a Formik field by name, so a form field only needs
 * `{...attach("email")}` instead of repeating name/value/onChange every time.
 */
export function createAttach<T>(formik: AttachConfig<T>): AttachFunc {
	return (name: string) => {
		const error = (formik.errors as Record<string, unknown>)[name];
		return {
			name,
			onChange: formik.handleChange,
			value: (formik.values as Record<string, unknown>)[name],
			error: typeof error === "string" ? error : undefined,
		};
	};
}
