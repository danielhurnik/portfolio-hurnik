/** Only the Google Calendar connection reads these, and it is not available here. */
export const cookies = async () => ({ get: () => undefined, set: () => undefined });
export const headers = async () => new Headers();
