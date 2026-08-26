export const GITHUB_USER = "danielhurnik";

export const SOCIAL = {
	github: `https://github.com/${GITHUB_USER}`,
	linkedin: "https://www.linkedin.com/in/daniel-hurník-077b27231/",
} as const;

export const CONTACT = {
	email: "daniel.gurnik@gmail.com",
	phone: "+420 608 400 842",
	phoneHref: "tel:+420608400842",
} as const;

export const MAIN_URL = `https://${GITHUB_USER}.github.io/portfolio-hurnik`;

export const repo = (name: string) => `https://github.com/${GITHUB_USER}/${name}`;
