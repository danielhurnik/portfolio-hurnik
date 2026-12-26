import { currentPath, router } from "./router";

export const unstable_cache = <Load extends (...args: never[]) => unknown>(load: Load): Load => load;
export const updateTag = (): void => {};
export const revalidateTag = (): void => {};
export function revalidatePath(path: string): void {
  if (path === currentPath()) router.refresh();
}
