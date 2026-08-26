import ThemeSwitcher from "./helper-components/ThemeSwitcher";
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../i18n/translations";

const Navbar = () => {
	const { language, setLanguage } = useLanguage();
	const t = translations[language];

	return (
		<header className="w-full z-40 shrink-0">
			<div className="px-4 md:px-6">
				<div className="flex justify-between items-center h-14">
					<a
						href="#"
						className="group flex items-baseline gap-2 no-underline"
						aria-label="Daniel Hurník — home"
					>
						<span
							className="text-sm font-semibold tracking-tight"
							style={{ color: "var(--color-text)" }}
						>
							Daniel Hurník
						</span>
						<span
							className="hidden sm:inline text-[11px]"
							style={{ color: "var(--color-faint)" }}
						>
							/ {t.home.role}
						</span>
					</a>
					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={() => setLanguage(language === "en" ? "cs" : "en")}
							className="ghost-button text-[11px] px-2.5 py-1.5 font-mono tracking-wider cursor-pointer"
							aria-label={t.nav.switchLanguage}
						>
							{language === "en" ? "CS" : "EN"}
						</button>
						<ThemeSwitcher />
					</div>
				</div>
			</div>
		</header>
	);
};

export default Navbar;
