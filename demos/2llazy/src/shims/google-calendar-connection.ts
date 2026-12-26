/** Connecting a calendar means signing in at Google. Here it is never connected. */
export const GOOGLE_PROVIDER = "google";
export const SETTINGS_PATH = "/settings";
export const CALENDAR_ERROR_PARAM = "googleCalendarError";
export const CONNECT_STARTED_COOKIE = "google-calendar-connect-started";
export const CONNECT_ATTEMPT_TTL_SECONDS = 0;
export const GOOGLE_CALENDAR_CONSENT_PARAMS = {};

export const callbackUrlFromHeaders = () => "";
export const forgetGoogleCalendarGrant = async () => {};
export const getGoogleCalendarStatus = async () => ({
  connected: false, email: null, testUserEmail: null, syncEnabled: false, callbackUrl: "", problem: null,
});
