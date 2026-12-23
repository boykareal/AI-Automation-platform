export interface IAgentClient {
  _id: string;
  userId?: string;
  name: string;
  knowledgeBase: string;
  instructions: string;
  tools: string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type AgentStatusFilter = "all" | "active" | "paused";
