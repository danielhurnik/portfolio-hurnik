/** The few things upstream asks of Node's Buffer when it stores and reads a CV. */
function from(source: ArrayBuffer | Uint8Array): Uint8Array {
  const bytes = new Uint8Array(source);
  return Object.assign(bytes, { toString: () => new TextDecoder().decode(bytes) });
}

Object.assign(globalThis, { Buffer: { from } });
