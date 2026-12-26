import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { router } from "./router";

export default function Link({ href = "/", onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    router.push(href);
  };
  return <a {...rest} href={`#${href}`} onClick={follow} />;
}
