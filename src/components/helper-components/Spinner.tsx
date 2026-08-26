const Spinner = () => (
	<span role="status" className="inline-flex items-center justify-center">
		<svg
			aria-hidden="true"
			className="w-4 h-4 animate-spin"
			viewBox="0 0 24 24"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
		>
			<circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
			<path
				d="M22 12a10 10 0 0 0-10-10"
				stroke="currentColor"
				strokeWidth="3"
				strokeLinecap="round"
			/>
		</svg>
		<span className="sr-only">Loading…</span>
	</span>
);

export default Spinner;
