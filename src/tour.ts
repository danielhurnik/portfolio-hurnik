import { useSyncExternalStore } from "react";
import { PROJECTS } from "./consts/Projects";
import { skillGroups } from "./consts/Skills";
import type { Copy } from "./i18n/translations";
import type { Section, Stop } from "./scene/world";

export const SECTIONS: Section[] = ["experience", "projects", "skills", "contact"];

const STOPS: Record<Section, number> = {
	experience: 4,
	projects: PROJECTS.length,
	skills: skillGroups.length,
	contact: 1,
};

/** Every place the camera can go, in tour order. The overview comes first. */
export const TOUR: Stop[] = [
	null,
	...SECTIONS.flatMap((section) =>
		Array.from({ length: STOPS[section] }, (_, index) => ({ section, index })),
	),
];

export const hrefFor = (stop: Stop) => {
	if (!stop) return "#";
	return stop.section === "contact" ? "#contact" : `#${stop.section}/${stop.index + 1}`;
};

/** Short name of a stop, used for links and prompts. */
export function nameOf(t: Copy, stop: Stop) {
	if (!stop) return t.tour.overview;
	if (stop.section === "experience") return t.experience.positions[stop.index].company;
	if (stop.section === "projects") return t.projects.items[stop.index].title;
	if (stop.section === "skills") return t.skills.groups[skillGroups[stop.index].id];
	return t.sections.contact;
}

const positionOf = (hash: string) => {
	const [section, number = "1"] = hash.replace(/^#/, "").replace(/\/cv$/, "").split("/");
	const found = TOUR.findIndex((stop) => stop?.section === section && String(stop.index + 1) === number);
	return Math.max(found, 0);
};

const subscribe = (notify: () => void) => {
	window.addEventListener("hashchange", notify);
	return () => window.removeEventListener("hashchange", notify);
};

/** The current position in the tour. It lives in the URL, so links and Back work. */
export const useTourPosition = () => useSyncExternalStore(subscribe, () => positionOf(window.location.hash));

/** Moves without filling up the browser history, for scrolling and arrow keys. */
export const moveTo = (position: number) => {
	const next = Math.min(Math.max(position, 0), TOUR.length - 1);
	if (next === positionOf(window.location.hash)) return;
	window.history.replaceState(null, "", hrefFor(TOUR[next]));
	window.dispatchEvent(new HashChangeEvent("hashchange"));
};

/** An open demo has an address of its own, so it can be linked to and Back closes it. */
export const demoHref = (project: number) => `#projects/${project + 1}/demo`;
const demoOf = (hash: string) => {
	const stop = TOUR[positionOf(hash)];
	return stop?.section === "projects" && hash.endsWith("/demo") && PROJECTS[stop.index].demo ? stop.index : null;
};
export const useOpenDemo = () => useSyncExternalStore(subscribe, () => demoOf(window.location.hash));
export const closeDemo = () => {
	window.history.replaceState(null, "", window.location.hash.replace(/\/demo$/, ""));
	window.dispatchEvent(new HashChangeEvent("hashchange"));
};

/** So does the CV, which opens on top of any stop. */
export const cvHref = (stop: Stop) => (stop ? `${hrefFor(stop)}/cv` : "#cv");
export const useOpenCv = () => useSyncExternalStore(subscribe, () => /^#(.+\/)?cv$/.test(window.location.hash));
export const closeCv = () => {
	window.history.replaceState(null, "", window.location.hash.replace(/\/?cv$/, ""));
	window.dispatchEvent(new HashChangeEvent("hashchange"));
};

/** Short names of the floors for the lift, from the top down. */
export const floorNames = ({ game }: Copy) => [...game.floors, game.ground];
