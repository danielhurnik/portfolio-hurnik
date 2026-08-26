import React from "react";
import { X } from "lucide-react";

interface ModalProps {
	isOpen: boolean;
	onClose: () => void;
	label?: string;
	children: React.ReactNode;
}

const Modal: React.FunctionComponent<ModalProps> = (props) => {
	const { isOpen, onClose } = props;
	const contentRef = React.useRef<HTMLDivElement>(null);

	React.useEffect(() => {
		if (!isOpen) return;

		document.body.classList.add("overflow-hidden");
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
		};
		document.addEventListener("keydown", handleKeyDown);
		contentRef.current?.focus();

		return () => {
			document.body.classList.remove("overflow-hidden");
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [isOpen, onClose]);

	return (
		<div
			className={`modal-backdrop ${isOpen ? "open" : ""}`}
			onClick={onClose}
			aria-hidden={!isOpen}
		>
			<div
				ref={contentRef}
				className={`modal-content ${isOpen ? "open" : ""}`}
				onClick={(e) => e.stopPropagation()}
				role="dialog"
				aria-modal="true"
				aria-label={props.label}
				tabIndex={-1}
			>
				<button
					type="button"
					className="icon-link absolute top-3 right-3"
					onClick={onClose}
					aria-label="Close"
				>
					<X size={16} />
				</button>
				{props.children}
			</div>
		</div>
	);
};

export default Modal;
