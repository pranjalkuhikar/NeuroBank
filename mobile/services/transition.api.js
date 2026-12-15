import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getAuthToken } from "./tokenStorage.js";

// Define a service using a base URL and expected endpoints
export const transitionApi = createApi({
  reducerPath: "transitionApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `http://${process.env.EXPO_PUBLIC_API_URL}:3004/api/transition`,
    credentials: "include",
    prepareHeaders: async (headers) => {
      const token = await getAuthToken();
      if (token && !headers.has("authorization")) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["Transition"],
  endpoints: (build) => ({
    createTransition: build.mutation({
      query: (body) => ({
        url: "/createTransition",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Transition"],
    }),
    getHistory: build.query({
      query: (arg) => {
        const accountId = typeof arg === "object" ? arg.accountId : arg;
        const page = typeof arg === "object" && arg.page ? arg.page : 1;
        const limit = typeof arg === "object" && arg.limit ? arg.limit : 50;
        return {
          url: `/history/${accountId}?page=${page}&limit=${limit}`,
          method: "GET",
        };
      },
      providesTags: ["Transition"],
    }),
  }),
});

export const { useCreateTransitionMutation, useGetHistoryQuery } =
  transitionApi;
