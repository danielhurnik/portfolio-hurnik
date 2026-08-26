import type { ModalProps } from "../sections/About";
import WorkPosition from "./WorkPosition";
import { useLanguage } from "../../context/LanguageContext";
import { translations } from "../../i18n/translations";

interface WorkExperienceProps {
	setModalOpen: React.Dispatch<React.SetStateAction<ModalProps>>;
}

const WorkExperience: React.FunctionComponent<WorkExperienceProps> = (props) => {
	const { language } = useLanguage();
	const t = translations[language];

	return (
		<div>
			<div className="flex items-baseline justify-between gap-3 mb-4">
				<p
					className="text-[10px] uppercase tracking-[0.18em] font-medium"
					style={{ color: "var(--color-dim)" }}
				>
					{t.experience.sectionLabel}
				</p>
				<p className="text-[10px]" style={{ color: "var(--color-faint)" }}>
					{t.experience.detailHint}
				</p>
			</div>

			<div className="flex flex-col gap-0.5 -mx-2">
				{t.experience.positions.map((pos) => (
					<WorkPosition
						key={`${pos.company}-${pos.period}`}
						onModalOpen={props.setModalOpen}
						positionTitle={pos.title}
						company={pos.company}
						meta={pos.meta}
						isCurrent={"current" in pos ? pos.current : false}
						currentLabel={t.experience.current}
						totalStayInPosition={pos.period}
						acquiredSkills={[...pos.skills]}
						personalAdvancements={[...pos.advancements]}
						positionDescription={pos.description}
					/>
				))}
			</div>

			<div className="mt-6 pt-5" style={{ borderTop: "1px solid var(--color-border)" }}>
				<p
					className="text-[10px] uppercase tracking-[0.18em] font-medium mb-3"
					style={{ color: "var(--color-faint)" }}
				>
					{t.experience.partTime}
				</p>
				<div className="space-y-2">
					{t.experience.partTimeJobs.map((job) => (
						<div key={job.company} className="flex justify-between gap-3 text-xs">
							<span style={{ color: "var(--color-muted)" }}>
								{job.role} · {job.company}
							</span>
							<span className="whitespace-nowrap" style={{ color: "var(--color-faint)" }}>
								{job.period}
							</span>
						</div>
					))}
				</div>
			</div>
		</div>
	);
};

export default WorkExperience;
