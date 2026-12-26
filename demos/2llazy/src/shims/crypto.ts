/** Only used to store a fingerprint of a description. Nothing in the demo reads it back. */
export function createHash() {
  let hash = 0x811c9dc5;
  const api = {
    update(text: string) {
      for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
      return api;
    },
    digest: () => hash.toString(16).padStart(8, "0"),
  };
  return api;
}
