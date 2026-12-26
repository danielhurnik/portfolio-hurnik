// Push needs a phone. The app already skips it on the web, so only these two are ever called.
export function setNotificationHandler() {}
export function addNotificationResponseReceivedListener() {
  return { remove() {} };
}
