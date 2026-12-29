import "axios";

declare module "axios" {
  // oxlint-disable-next-line typescript/no-unused-vars -- declaration merging requires the same type parameters
  export interface AxiosRequestConfig<D = any, P = any> {
    shouldFailWhenOffline?: boolean;
  }
}
