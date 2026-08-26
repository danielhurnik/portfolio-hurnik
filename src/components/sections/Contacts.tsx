import React from "react";
import emailjs from "emailjs-com";
import { useFormik, type FormikValues } from "formik";
import toast from "react-hot-toast";
import { Github, Linkedin } from "lucide-react";
import { createAttach } from "../../helper-functions/CreateAttach";
import Spinner from "../helper-components/Spinner";
import Column from "../helper-components/Column";
import { useLanguage } from "../../context/LanguageContext";
import { translations } from "../../i18n/translations";
import { CONTACT, SOCIAL } from "../../consts/Profile";

interface FormikProps {
	userName: string;
	email: string;
	message: string;
}

const toastStyle = (borderColor: string) => ({
	border: "1px solid",
	borderColor,
	background: "var(--color-surface)",
	color: "var(--color-text)",
});

const Contacts: React.FunctionComponent<{ index: number }> = ({ index }) => {
	const { language } = useLanguage();
	const t = translations[language];
	const [isSending, setIsSending] = React.useState(false);

	const formik = useFormik<FormikProps>({
		initialValues: { userName: "", email: "", message: "" },
		onSubmit: handleSubmit,
		validateOnBlur: false,
		validateOnChange: false,
		validateOnMount: false,
	});

	const rawAttach = createAttach(formik);
	// `error` is form state, not a DOM attribute — keep it off the input element.
	const attach = (name: string) => {
		const { error: _error, ...domProps } = rawAttach(name);
		void _error;
		return domProps;
	};

	async function handleSubmit(values: FormikValues) {
		setIsSending(true);
		try {
			await emailjs.send(
				import.meta.env.VITE_SERVICE_ID,
				import.meta.env.VITE_TEMPLATE_ID,
				{
					name: values.userName,
					email: values.email,
					message: values.message,
					time: new Date().toLocaleString(),
				},
				import.meta.env.VITE_PUBLIC_KEY,
			);
			toast.success(t.contact.success, {
				position: "bottom-right",
				style: toastStyle("#22c55e"),
			});
			formik.resetForm();
		} catch (error) {
			toast.error(error ? String(error) : t.contact.error, {
				position: "bottom-right",
				style: toastStyle("#ef4444"),
			});
		} finally {
			setIsSending(false);
		}
	}

	const details = [
		{ label: t.contact.emailLabel, value: CONTACT.email, href: `mailto:${CONTACT.email}` },
		{ label: t.contact.phoneLabel, value: CONTACT.phone, href: CONTACT.phoneHref },
		{ label: t.contact.locationLabel, value: t.contact.locationValue },
	];

	return (
		<Column title={t.columns.contact} index={index}>
			<p className="text-sm leading-relaxed mb-6" style={{ color: "var(--color-muted)" }}>
				{t.contact.intro}
			</p>

			<div className="space-y-3.5 mb-6">
				{details.map(({ label, value, href }) => (
					<div key={label}>
						<p
							className="text-[10px] uppercase tracking-[0.18em] mb-1"
							style={{ color: "var(--color-dim)" }}
						>
							{label}
						</p>
						{href ? (
							<a href={href} className="link-quiet text-sm">
								{value}
							</a>
						) : (
							<span className="text-sm" style={{ color: "var(--color-muted)" }}>
								{value}
							</span>
						)}
					</div>
				))}
			</div>

			<div className="flex items-center gap-1.5 mb-6 -ml-1.5">
				<a
					href={SOCIAL.github}
					target="_blank"
					rel="noopener noreferrer"
					className="icon-link"
					aria-label="GitHub"
					title="GitHub"
				>
					<Github size={16} />
				</a>
				<a
					href={SOCIAL.linkedin}
					target="_blank"
					rel="noopener noreferrer"
					className="icon-link"
					aria-label="LinkedIn"
					title="LinkedIn"
				>
					<Linkedin size={16} />
				</a>
			</div>

			<div className="pt-6" style={{ borderTop: "1px solid var(--color-border)" }}>
				<form className="space-y-2.5" onSubmit={formik.handleSubmit}>
					<input
						{...attach("userName")}
						id="userName"
						name="userName"
						type="text"
						required
						autoComplete="name"
						value={formik.values.userName}
						className="field"
						placeholder={t.contact.namePlaceholder}
					/>
					<input
						{...attach("email")}
						id="email"
						name="email"
						type="email"
						required
						autoComplete="email"
						value={formik.values.email}
						className="field"
						placeholder={t.contact.emailPlaceholder}
					/>
					<textarea
						{...attach("message")}
						id="message"
						name="message"
						required
						rows={4}
						value={formik.values.message}
						className="field resize-none"
						placeholder={t.contact.messagePlaceholder}
					/>
					<button type="submit" className="submit-button" disabled={isSending}>
						{isSending ? <Spinner /> : t.contact.submit}
					</button>
				</form>
			</div>
		</Column>
	);
};

export default Contacts;
