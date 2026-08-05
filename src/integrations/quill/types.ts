export type AgentLightEvent = {
  type?: string;
  delta?: string;
  result?: unknown;
  [key: string]: unknown;
};

export type AgentLightSseEvent = AgentLightEvent | string;
