import { router, usePlace } from "./router";

export const useRouter = () => router;
export const usePathname = () => usePlace().path;
export const useSearchParams = () => new URLSearchParams(usePlace().search);
export function redirect(href: string): never {
  throw new Error(`The demo has no page at ${href}`);
}
