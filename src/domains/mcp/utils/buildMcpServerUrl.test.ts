import { describe, expect, it } from "vitest";

import { buildMcpServerUrl } from "./buildMcpServerUrl";

describe("buildMcpServerUrl", () => {
  it("appends the MCP path to the versioned backend API URL", () => {
    expect(buildMcpServerUrl("https://api.example.test/api/v02")).toBe(
      "https://api.example.test/api/v02/mcp"
    );
  });

  it("does not double the slash when the API URL ends with one", () => {
    expect(buildMcpServerUrl("https://api.example.test/api/v02/")).toBe(
      "https://api.example.test/api/v02/mcp"
    );
  });
});
