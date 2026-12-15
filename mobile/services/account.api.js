import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getAuthToken } from "./tokenStorage.js";

// Define a service using a base URL and expected endpoints
export const accountApi = createApi({
  reducerPath: "accountApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `http://${process.env.EXPO_PUBLIC_API_URL}:3003/api/account`,
    credentials: "include",
    prepareHeaders: async (headers) => {
      const token = await getAuthToken();
      if (token && !headers.has("authorization")) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Account"],
  endpoints: (build) => ({
    createAccount: build.mutation({
      query: (body) => ({
        url: "/createAccount",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Account"],
    }),
    getAccount: build.query({
      query: () => ({
        url: "/getAccount",
        method: "GET",
      }),
      providesTags: ["Account"],
    }),
    getAccounts: build.query({
      query: () => ({
        url: "/getAccounts",
        method: "GET",
      }),
      providesTags: ["Account"],
    }),
    user: build.query({
      query: () => ({
        url: "/user",
        method: "GET",
      }),
    }),
  }),
});

export const {
  useCreateAccountMutation,
  useGetAccountQuery,
  useGetAccountsQuery,
  useUserQuery,
} = accountApi;
