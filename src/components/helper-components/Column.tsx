import React from "react";

interface ColumnProps {
	title: string;
	index: number;
	children: React.ReactNode;
}

const Column: React.FunctionComponent<ColumnProps> = ({ title, index, children }) => {
	return (
		<section
			className="column-card h-full w-[86vw] max-w-[400px] shrink-0 flex flex-col rounded-2xl overflow-hidden snap-start"
			aria-label={title}
		>
			<header className="shrink-0 column-head px-5 py-3.5 flex items-baseline gap-2.5 backdrop-blur-md">
				<span className="column-index text-[10px] font-mono">
					{String(index).padStart(2, "0")}
				</span>
				<h2
					className="text-[11px] uppercase tracking-[0.22em] font-medium"
					style={{ color: "var(--color-dim)" }}
				>
					{title}
				</h2>
			</header>
			<div className="column-body flex-1 overflow-y-auto px-5 py-6">{children}</div>
		</section>
	);
};

export default Column;
