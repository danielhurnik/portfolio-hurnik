import React from "react";
import type { ModalProps } from "../sections/About";
import SkillsAcquired from "../helper-components/SkilllsAcquired";
import DescriptionList from "../helper-components/DescriptionList";
import { useLanguage } from "../../context/LanguageContext";
import { translations } from "../../i18n/translations";

const PositionDialog: React.FunctionComponent<ModalProps> = (props) => {
	const { language } = useLanguage();
	const t = translations[language];

	return (
		<div className="pr-6">
			<header className="mb-6">
				<h2 className="text-xl font-semibold tracking-tight" style={{ color: "var(--color-text)" }}>
					{props.positionTitle}
				</h2>
				<div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
					{props.company && <span style={{ color: "var(--color-muted)" }}>{props.company}</span>}
					{props.company && <span style={{ color: "var(--color-faint)" }}>·</span>}
					<span style={{ color: "var(--color-accent-text)" }}>{props.totalStayInPosition}</span>
					{props.meta && (
						<>
							<span style={{ color: "var(--color-faint)" }}>·</span>
							<span style={{ color: "var(--color-faint)" }}>{props.meta}</span>
						</>
					)}
				</div>
			</header>

			<DescriptionList description={props.positionDescription} />

			<div
				className="mt-7 pt-6 grid grid-cols-1 sm:grid-cols-2 gap-6"
				style={{ borderTop: "1px solid var(--color-border)" }}
			>
				<SkillsAcquired
					acquiredSkills={props.acquiredSkills ?? []}
					typeOfSkills={t.experience.dialogStack}
				/>
				{props.personalAdvancements && props.personalAdvancements.length > 0 && (
					<SkillsAcquired
						acquiredSkills={props.personalAdvancements}
						typeOfSkills={t.experience.dialogHighlights}
						accent
					/>
				)}
			</div>
		</div>
	);
};

export default PositionDialog;
