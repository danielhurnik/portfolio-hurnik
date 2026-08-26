import React from "react";
import { Toaster } from "react-hot-toast";
import { ChevronLeft, ChevronRight } from "lucide-react";

import "./index.css";

import LoadingScreen from "./components/LoadingScreen";
import Navbar from "./components/Navbar";
import Home from "./components/sections/Home";
import About from "./components/sections/About";
import Projects from "./components/sections/Projects";
import Skills from "./components/sections/Skills";
import Contacts from "./components/sections/Contacts";
import { ThemeProvider } from "./context/ThemeContext";
import { LanguageProvider, useLanguage } from "./context/LanguageContext";
import { translations } from "./i18n/translations";

export { MAIN_URL } from "./consts/Profile";

const SECTION_COUNT = 5;

const AppShell: React.FunctionComponent = () => {
	const { language } = useLanguage();
	const t = translations[language];

	const [isLoaded, setIsLoaded] = React.useState<boolean>(
		() => window.sessionStorage.getItem("isLoaded") === "true",
	);
	const scrollRef = React.useRef<HTMLDivElement>(null);
	const [canScrollLeft, setCanScrollLeft] = React.useState(false);
	const [canScrollRight, setCanScrollRight] = React.useState(true);
	const [activeIndex, setActiveIndex] = React.useState(0);

	React.useEffect(() => {
		if (isLoaded) window.sessionStorage.setItem("isLoaded", "true");
	}, [isLoaded]);

	React.useEffect(() => {
		const handleMouseMove = (e: MouseEvent) => {
			document.documentElement.style.setProperty("--spotlight-x", `${e.clientX}px`);
			document.documentElement.style.setProperty("--spotlight-y", `${e.clientY}px`);
		};
		window.addEventListener("mousemove", handleMouseMove);
		return () => window.removeEventListener("mousemove", handleMouseMove);
	}, []);

	const updateScrollState = React.useCallback(() => {
		const el = scrollRef.current;
		if (!el) return;
		setCanScrollLeft(el.scrollLeft > 8);
		setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);

		const maxScroll = el.scrollWidth - el.clientWidth;
		const ratio = maxScroll > 0 ? el.scrollLeft / maxScroll : 0;
		setActiveIndex(Math.round(ratio * (SECTION_COUNT - 1)));
	}, []);

	React.useEffect(() => {
		const el = scrollRef.current;
		if (!el) return;
		el.addEventListener("scroll", updateScrollState, { passive: true });
		window.addEventListener("resize", updateScrollState);
		updateScrollState();
		return () => {
			el.removeEventListener("scroll", updateScrollState);
			window.removeEventListener("resize", updateScrollState);
		};
	}, [updateScrollState]);

	// A vertical wheel over the rail should move it sideways — the natural
	// gesture on a laptop trackpad or a plain mouse.
	React.useEffect(() => {
		const el = scrollRef.current;
		if (!el) return;
		const handleWheel = (e: WheelEvent) => {
			if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
			const target = e.target as HTMLElement | null;
			const scrollableColumn = target?.closest<HTMLElement>(".column-body");
			if (scrollableColumn && scrollableColumn.scrollHeight > scrollableColumn.clientHeight) return;
			e.preventDefault();
			el.scrollBy({ left: e.deltaY });
		};
		el.addEventListener("wheel", handleWheel, { passive: false });
		return () => el.removeEventListener("wheel", handleWheel);
	}, []);

	const scrollToSection = React.useCallback((index: number) => {
		const el = scrollRef.current;
		if (!el) return;
		const maxScroll = el.scrollWidth - el.clientWidth;
		const clamped = Math.min(Math.max(index, 0), SECTION_COUNT - 1);
		el.scrollTo({
			left: (clamped / (SECTION_COUNT - 1)) * maxScroll,
			behavior: "smooth",
		});
	}, []);

	React.useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			const tag = (e.target as HTMLElement)?.tagName;
			if (tag === "INPUT" || tag === "TEXTAREA") return;
			if (e.key === "ArrowRight") scrollToSection(activeIndex + 1);
			if (e.key === "ArrowLeft") scrollToSection(activeIndex - 1);
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [activeIndex, scrollToSection]);

	const columnTitles = [
		t.columns.about,
		t.columns.experience,
		t.columns.skills,
		t.columns.projects,
		t.columns.contact,
	];

	return (
		<>
			{!isLoaded && <LoadingScreen onComplete={() => setIsLoaded(true)} />}
			<div
				className={`app-shell h-dvh flex flex-col relative overflow-hidden transition-opacity duration-700 ${isLoaded ? "opacity-100" : "opacity-0"}`}
				style={{ color: "var(--color-text)" }}
			>
				<div className="spotlight pointer-events-none fixed inset-0 z-30" aria-hidden="true" />
				<Navbar />

				<main
					className="flex-1 overflow-x-auto overflow-y-hidden no-scrollbar"
					ref={scrollRef}
				>
					<div className="flex h-full gap-4 px-4 pb-4 md:gap-5 md:px-6 md:pb-5 snap-x snap-mandatory md:snap-none">
						<Home index={1} />
						<About index={2} />
						<Skills index={3} />
						<Projects index={4} />
						<Contacts index={5} />
					</div>
				</main>

				<nav
					className="shrink-0 flex items-center justify-center gap-1.5 pb-4 pt-1"
					aria-label="Sections"
				>
					{columnTitles.map((title, i) => (
						<button
							key={title}
							type="button"
							className="rail-dot"
							data-active={i === activeIndex}
							onClick={() => scrollToSection(i)}
							aria-label={title}
							aria-current={i === activeIndex ? "true" : undefined}
						/>
					))}
				</nav>

				{canScrollLeft && (
					<button
						type="button"
						onClick={() => scrollToSection(activeIndex - 1)}
						className="scroll-arrow hidden md:flex items-center justify-center fixed left-2 top-1/2 -translate-y-1/2 z-40 rounded-full p-2 backdrop-blur-md cursor-pointer"
						aria-label={t.nav.scrollLeft}
					>
						<ChevronLeft size={18} />
					</button>
				)}
				{canScrollRight && (
					<button
						type="button"
						onClick={() => scrollToSection(activeIndex + 1)}
						className="scroll-arrow hidden md:flex items-center justify-center fixed right-2 top-1/2 -translate-y-1/2 z-40 rounded-full p-2 backdrop-blur-md cursor-pointer"
						aria-label={t.nav.scrollRight}
					>
						<ChevronRight size={18} />
					</button>
				)}

				<Toaster />
			</div>
		</>
	);
};

const App: React.FunctionComponent = () => (
	<LanguageProvider>
		<ThemeProvider>
			<AppShell />
		</ThemeProvider>
	</LanguageProvider>
);

export default App;
