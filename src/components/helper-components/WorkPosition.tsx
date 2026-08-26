import React from "react";
import { ArrowUpRight } from "lucide-react";
import type { ModalProps } from "../sections/About";

interface WorkPositionProps extends Omit<ModalProps, "isOpen"> {
	onModalOpen: React.Dispatch<React.SetStateAction<ModalProps>>;
	company?: string;
	meta?: string;
	isCurrent?: boolean;
	currentLabel: string;
}

const WorkPosition: React.FunctionComponent<WorkPositionProps> = (props) => {
	const {
		acquiredSkills,
		onModalOpen,
		personalAdvancements,
		positionDescription,
		positionTitle,
		totalStayInPosition,
		company,
		meta,
		isCurrent,
		currentLabel,
	} = props;

	return (
		<button
			type="button"
			className="position-row group"
			aria-label={`${positionTitle} at ${company} — open details`}
			onClick={() =>
				onModalOpen({
					isOpen: true,
					acquiredSkills,
					personalAdvancements,
					positionDescription,
					positionTitle,
					totalStayInPosition,
					company,
					meta,
				})
			}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<div className="flex items-center gap-2 flex-wrap">
						<span
							className="position-title text-sm font-medium"
							style={{ color: "var(--color-text)" }}
						>
							{positionTitle}
						</span>
						{isCurrent && <span className="badge-current">{currentLabel}</span>}
					</div>
					{company && (
						<p className="text-xs mt-1" style={{ color: "var(--color-muted)" }}>
							{company}
						</p>
					)}
					{meta && (
						<p className="text-[11px] mt-0.5" style={{ color: "var(--color-faint)" }}>
							{meta}
						</p>
					)}
				</div>
				<div className="flex items-center gap-1.5 shrink-0 pt-0.5">
					<span
						className="text-[11px] whitespace-nowrap"
						style={{ color: "var(--color-dim)" }}
					>
						{totalStayInPosition}
					</span>
					<ArrowUpRight size={13} className="position-arrow" aria-hidden="true" />
				</div>
			</div>
		</button>
	);
};

export default WorkPosition;
