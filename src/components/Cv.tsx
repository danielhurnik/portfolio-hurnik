import { useEffect, useRef } from "react";
import { Download, X } from "lucide-react";
import type { Copy } from "../i18n/translations";
import { closeCv } from "../tour";

/** The CV on a sheet of paper inside the page. Browsers like to open a PDF in a tab of its own. */
export default function Cv({ t }: { t: Copy["home"] }) {
	const dialog = useRef<HTMLDialogElement>(null);
	const heading = useRef<HTMLHeadingElement>(null);

	useEffect(() => {
		const element = dialog.current;
		element?.showModal();
		heading.current?.focus();
		return () => element?.close();
	}, []);

	return (
		<dialog
			ref={dialog}
			className="reader"
			aria-labelledby="reader-title"
			onCancel={(e) => {
				e.preventDefault();
				closeCv();
			}}
			onClick={(e) => {
				if (e.target === e.currentTarget) closeCv();
			}}
		>
			<div>
				<header>
					<h2 id="reader-title" ref={heading} tabIndex={-1}>{t.name}</h2>
					<a className="button" href={t.resumeUrl} download><Download size={18} />{t.resumeLabel}</a>
					<button className="close" type="button" aria-label={t.resumeClose} title={t.resumeClose} onClick={closeCv}><X size={20} /></button>
				</header>
				<iframe
					src={t.resumePage}
					title={`${t.name}, CV`}
					onLoad={(e) => {
						// Keys pressed after a click on the text stay in there.
						e.currentTarget.contentWindow?.addEventListener("keydown", (key) => {
							if (key.key === "Escape") closeCv();
						});
					}}
				/>
			</div>
		</dialog>
	);
}
