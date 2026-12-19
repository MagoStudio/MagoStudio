const MCP_SERVER_PATH_UNDER_VERSIONED_API = "/mcp";

export const buildMcpServerUrl = (versionedBackendApiUrl: string): string =>
  `${versionedBackendApiUrl.replace(/\/+$/, "")}${MCP_SERVER_PATH_UNDER_VERSIONED_API}`;
