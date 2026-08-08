import { HTTP } from "./endpoints";
import { makeRequest } from "./makeRequest";

export const tenantApi = {
  deleteTenant: async () => {
    return makeRequest<{ data: any }>({
      method: HTTP.DELETE,
      url: "/tenant",
    });
  },
};
