// The three node:path functions the Markdown loader uses, for "/" paths only.
export const join = (...parts: string[]) => parts.join("/");
export const relative = (from: string, to: string) => to.slice(from.length + 1);
export const basename = (path: string) => path.slice(path.lastIndexOf("/") + 1);
