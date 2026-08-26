import React from "react";
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../i18n/translations";

interface LoadingScreenProps {
	onComplete: () => void;
}

const INTRO_DURATION = 1400;
const EXIT_DURATION = 450;

const prefersReducedMotion = () =>
	typeof window !== "undefined" &&
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const LoadingScreen: React.FunctionComponent<LoadingScreenProps> = ({ onComplete }) => {
	const { language } = useLanguage();
	const t = translations[language];
	const [exiting, setExiting] = React.useState(false);

	// Keep the latest callback without restarting the timers on every render.
	const onCompleteRef = React.useRef(onComplete);
	onCompleteRef.current = onComplete;

	const dismiss = React.useCallback(() => {
		setExiting((alreadyExiting) => {
			if (alreadyExiting) return true;
			window.setTimeout(() => onCompleteRef.current(), EXIT_DURATION);
			return true;
		});
	}, []);

	React.useEffect(() => {
		// Anyone who has asked for reduced motion skips the intro entirely.
		if (prefersReducedMotion()) {
			onCompleteRef.current();
			return;
		}

		const timer = window.setTimeout(dismiss, INTRO_DURATION);
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape" || e.key === "Enter" || e.key === " ") dismiss();
		};
		window.addEventListener("keydown", handleKeyDown);

		return () => {
			window.clearTimeout(timer);
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [dismiss]);

	return (
		<div
			className={`intro-screen fixed inset-0 z-50 flex flex-col items-center justify-center px-6 ${exiting ? "intro-exit" : ""}`}
			role="status"
			aria-live="polite"
			onClick={dismiss}
		>
			<div className="w-full max-w-[280px] text-center">
				<p
					className="intro-name intro-fade-up text-2xl sm:text-3xl font-semibold tracking-tight"
					style={{ animationDelay: "60ms" }}
				>
					{t.loading.greeting}
				</p>

				<div className="intro-rule my-4" aria-hidden="true" />

				<p
					className="intro-fade-up text-[11px] uppercase tracking-[0.18em]"
					style={{ color: "var(--color-dim)", animationDelay: "260ms" }}
				>
					{t.loading.subtitle}
				</p>

				<div
					className="mt-8 h-[2px] w-full overflow-hidden rounded-full"
					style={{ background: "var(--color-border)" }}
					aria-hidden="true"
				>
					<div
						className="intro-progress w-full"
						style={{ ["--intro-duration" as string]: `${INTRO_DURATION}ms` }}
					/>
				</div>
			</div>

			<button
				type="button"
				onClick={dismiss}
				className="absolute bottom-8 text-[11px] tracking-wide link-quiet"
			>
				{t.loading.skip}
			</button>
		</div>
	);
};

export default LoadingScreen;
