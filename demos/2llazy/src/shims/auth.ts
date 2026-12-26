import { USER } from "../data/user";

export const auth = async () => ({ user: { id: USER.id, name: USER.name, email: USER.email } });

export async function signIn(): Promise<never> {
  throw new Error("Signing in is not available in this demo");
}
