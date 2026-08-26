import { skillGroups } from "../../consts/Skills";
import SkillsAcquired from "../helper-components/SkilllsAcquired";
import Column from "../helper-components/Column";
import { useLanguage } from "../../context/LanguageContext";
import { translations } from "../../i18n/translations";

const Skills: React.FunctionComponent<{ index: number }> = ({ index }) => {
	const { language } = useLanguage();
	const t = translations[language];

	return (
		<Column title={t.columns.skills} index={index}>
			<p
				className="text-sm leading-relaxed mb-7 pb-6"
				style={{ color: "var(--color-muted)", borderBottom: "1px solid var(--color-border)" }}
			>
				{t.skills.bio}
			</p>
			<div className="space-y-6">
				{skillGroups.map((group) => (
					<SkillsAcquired
						key={group.id}
						acquiredSkills={group.skills}
						typeOfSkills={t.skills.groups[group.id]}
						accent={group.id === "ai"}
					/>
				))}
			</div>
		</Column>
	);
};

export default Skills;
