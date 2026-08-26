import React from "react";

interface DescriptionListProps {
	description?: string;
}

const DescriptionList: React.FunctionComponent<DescriptionListProps> = (props) => {
	const items = (props.description ?? "")
		.split("\n")
		.map((line) => line.trim())
		.filter((line) => line.startsWith("-"))
		.map((line) => line.replace(/^-\s*/, ""));

	if (items.length === 0) return null;

	return (
		<ul className="space-y-2.5 list-none p-0 m-0">
			{items.map((item, index) => (
				<li
					key={index}
					className="relative pl-5 text-sm leading-relaxed"
					style={{ color: "var(--color-muted)" }}
				>
					<span
						aria-hidden="true"
						className="absolute left-0 top-[0.55em] w-1.5 h-1.5 rounded-full"
						style={{ background: "var(--color-accent)" }}
					/>
					{item}
				</li>
			))}
		</ul>
	);
};

export default DescriptionList;
