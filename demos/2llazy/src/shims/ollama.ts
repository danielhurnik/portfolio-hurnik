/** No local model in a browser tab. Upstream treats Ollama as optional and works without it. */
export interface OllamaMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

const unavailable = async (): Promise<never> => {
  throw new Error("No local model in this demo");
};

export const ollamaAvailable = async (): Promise<boolean> => false;
export const ollamaPickModel = unavailable;
export const ollamaChatJson = unavailable;
export const ollamaEmbed = unavailable;
