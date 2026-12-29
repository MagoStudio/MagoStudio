import { expect, it, vi } from "vitest";

import { backendApiClient } from "@/lib/backend-api-client";

import { fetchShortChat } from "./fetchShortChat";

vi.mock("@/lib/backend-api-client", () => ({
  backendApiClient: { get: vi.fn() }
}));
vi.mock("../localStories", () => ({ isLocalStory: async () => false }));

it("keeps a user's quoted announcement while cleaning the assistant's message", async () => {
  const announcement =
    "I'll stop before rendering the scenes and wait for your go-ahead.";
  const content = `Add this dialogue. ${announcement}`;
  const message = { status: "COMPLETED", content, created_at: null };
  vi.mocked(backendApiClient.get).mockResolvedValue({
    data: [
      { ...message, id: "1", role: "user" },
      { ...message, id: "2", role: "assistant" },
      { ...message, id: "3", role: "assistant", content: null }
    ]
  });

  expect(await fetchShortChat("story")).toMatchObject([
    { content },
    { content: "Add this dialogue." },
    { content: null }
  ]);
});
