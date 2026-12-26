import type { ReactNode } from "react";
import { USER } from "../data/user";
import { notify } from "../notice";

const SESSION = { data: { user: { id: USER.id, name: USER.name, email: USER.email, image: null } }, status: "authenticated" };

export const useSession = () => SESSION;
export const SessionProvider = ({ children }: { children: ReactNode }) => <>{children}</>;
export async function signOut(): Promise<void> {
  notify("There is no sign-in in this demo, so there is nothing to log out of.");
}
