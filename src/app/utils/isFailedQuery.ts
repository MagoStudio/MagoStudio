interface QueryWithStatus {
  state: { status: "pending" | "error" | "success" };
}

export const isFailedQuery = (query: QueryWithStatus): boolean =>
  query.state.status === "error";
