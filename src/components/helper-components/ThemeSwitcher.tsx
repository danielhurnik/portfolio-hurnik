import React from "react";
import { Moon, Sun, Contrast, Check } from "lucide-react";
import { useTheme, type Theme } from "../../context/ThemeContext";

const THEMES: { id: Theme; label: string }[] = [
	{ id: "dark", label: "Dark" },
	{ id: "light", label: "Light" },
	{ id: "high-contrast", label: "High Contrast" },
];

const ThemeIcon: React.FunctionComponent<{ theme: Theme; size?: number }> = ({
	theme,
	size = 13,
}) => {
	if (theme === "light") return <Sun size={size} />;
	if (theme === "high-contrast") return <Contrast size={size} />;
	return <Moon size={size} />;
};

const ThemeSwitcher: React.FunctionComponent = () => {
	const { theme, setTheme } = useTheme();
	const [open, setOpen] = React.useState(false);
	const ref = React.useRef<HTMLDivElement>(null);

	React.useEffect(() => {
		if (!open) return;
		const handleClickOutside = (e: MouseEvent) => {
			if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
		};
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") setOpen(false);
		};
		document.addEventListener("mousedown", handleClickOutside);
		document.addEventListener("keydown", handleKeyDown);
		return () => {
			document.removeEventListener("mousedown", handleClickOutside);
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [open]);

	const current = THEMES.find((t) => t.id === theme);

	return (
		<div ref={ref} className="relative">
			<button
				type="button"
				onClick={() => setOpen((p) => !p)}
				aria-haspopup="listbox"
				aria-expanded={open}
				aria-label="Switch theme"
				className="ghost-button flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 cursor-pointer"
			>
				<ThemeIcon theme={theme} />
				<span className="hidden sm:inline">{current?.label}</span>
			</button>

			{open && (
				<div
					role="listbox"
					className="absolute right-0 top-full mt-1.5 rounded-lg z-50 py-1 min-w-[164px] overflow-hidden"
					style={{
						background: "var(--color-surface)",
						border: "1px solid var(--color-border-strong)",
						boxShadow: "var(--shadow-pop)",
					}}
				>
					{THEMES.map((option) => {
						const isActive = option.id === theme;
						return (
							<button
								key={option.id}
								type="button"
								role="option"
								aria-selected={isActive}
								onClick={() => {
									setTheme(option.id);
									setOpen(false);
								}}
								className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left cursor-pointer transition-colors duration-150"
								style={{
									color: isActive ? "var(--color-accent-text)" : "var(--color-muted)",
									background: isActive ? "var(--color-accent-soft)" : "transparent",
								}}
							>
								<ThemeIcon theme={option.id} />
								<span>{option.label}</span>
								{isActive && <Check size={12} className="ml-auto" />}
							</button>
						);
					})}
				</div>
			)}
		</div>
	);
};

export default ThemeSwitcher;
