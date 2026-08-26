import React from "react";

interface SkillsAcquiredProps {
	acquiredSkills: string[];
	typeOfSkills?: string;
	accent?: boolean;
	className?: string;
}

const SkillsAcquired: React.FunctionComponent<SkillsAcquiredProps> = (props) => {
	return (
		<div className={props.className}>
			{props.typeOfSkills && (
				<p
					className="text-[10px] uppercase tracking-[0.18em] font-medium mb-2.5"
					style={{ color: "var(--color-dim)" }}
				>
					{props.typeOfSkills}
				</p>
			)}
			<ul className="flex flex-wrap gap-1.5 list-none p-0 m-0">
				{props.acquiredSkills.map((skill) => (
					<li key={skill} className={props.accent ? "chip chip-accent" : "chip"}>
						{skill}
					</li>
				))}
			</ul>
		</div>
	);
};

export default SkillsAcquired;
