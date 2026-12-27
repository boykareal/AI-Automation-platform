export type ChatRole = "user" | "assistant";

export interface IChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt?: string;
}
