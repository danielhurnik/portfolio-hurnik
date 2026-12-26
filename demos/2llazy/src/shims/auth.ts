import { USER } from "../data/user";

export const auth = async () => ({ user: { id: USER.id, name: USER.name, email: USER.email } });
