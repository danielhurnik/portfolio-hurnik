// Only the real Google sign-in opens a browser window. The original reads localStorage on start,
// which fails in private windows and sandboxed frames.
export function maybeCompleteAuthSession() {}
