import type { MagoDesktopApi } from "../../desktop/shared/contracts";

interface ClerkRequest {
  url?: URL;
  headers?: HeadersInit;
  credentials?: RequestCredentials;
}

export const createNativeClerkRequestHooks = ({
  readClientToken,
  saveClientToken
}: Pick<MagoDesktopApi["account"], "readClientToken" | "saveClientToken">) => ({
  __internal_onBeforeRequest: async (request: ClerkRequest): Promise<void> => {
    request.credentials = "omit";
    request.url?.searchParams.set("_is_native", "1");
    const clientToken = await readClientToken();
    if (!clientToken) return;
    const headers = new Headers(request.headers);
    headers.set("Authorization", `Bearer ${clientToken}`);
    request.headers = headers;
  },
  __internal_onAfterResponse: async (
    _request: ClerkRequest,
    response: Pick<Response, "headers">
  ): Promise<void> => {
    const clientToken = response.headers
      .get("Authorization")
      ?.replace(/^Bearer /, "");
    if (!clientToken) return;
    await saveClientToken(clientToken);
  }
});
