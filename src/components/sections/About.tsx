import React from "react";
import Modal from "../helper-components/Modal";
import WorkExperience from "../helper-components/WorkExperience";
import PositionDialog from "../dialogs/PositionDialog";
import Column from "../helper-components/Column";
import { useLanguage } from "../../context/LanguageContext";
import { translations } from "../../i18n/translations";

export interface ModalProps {
	isOpen: boolean;
	acquiredSkills?: string[];
	positionDescription?: string;
	positionTitle?: string;
	personalAdvancements?: string[];
	totalStayInPosition?: string;
	company?: string;
	meta?: string;
}

const emptyModalProps: ModalProps = { isOpen: false };

const About: React.FunctionComponent<{ index: number }> = ({ index }) => {
	const { language } = useLanguage();
	const t = translations[language];
	const [modalOpen, setModalOpen] = React.useState<ModalProps>(emptyModalProps);

	return (
		<>
			<Column title={t.columns.experience} index={index}>
				<WorkExperience setModalOpen={setModalOpen} />
			</Column>
			<Modal
				isOpen={modalOpen.isOpen}
				onClose={() => setModalOpen(emptyModalProps)}
				label={modalOpen.positionTitle}
			>
				<PositionDialog {...modalOpen} />
			</Modal>
		</>
	);
};

export default About;
