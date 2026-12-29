export class ComfyPromptExecutionError extends Error {
  constructor(
    message: string,
    readonly nodeType?: string
  ) {
    super(message);
  }
}
