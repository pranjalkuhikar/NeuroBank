import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { clearAuthToken, getAuthToken, setAuthToken } from "./tokenStorage.js";

// Define a service using a base URL and expected endpoints
export const authApi = createApi({
  reducerPath: "authApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `http://${process.env.EXPO_PUBLIC_API_URL}:3001/api/auth`,
    credentials: "include",
    timeout: 15000,
    prepareHeaders: async (headers) => {
      const token = await getAuthToken();
      if (token && !headers.has("authorization")) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ["User"],
  endpoints: (build) => ({
    register: build.mutation({
      query: (body) => ({
        url: "/register",
        method: "POST",
        body,
      }),
      invalidatesTags: ["User"],
    }),
    login: build.mutation({
      query: (body) => ({
        url: "/login",
        method: "POST",
        body,
      }),
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.token) {
            await setAuthToken(data.token);
          }
        } catch {
          // Login failed; nothing to persist
        }
      },
      invalidatesTags: ["User"],
    }),
    logout: build.mutation({
      query: () => ({
        url: "/logout",
        method: "POST",
      }),
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          await clearAuthToken();
        }
      },
      invalidatesTags: ["User"],
    }),
    profile: build.query({
      query: () => ({
        url: "/profile",
        method: "GET",
      }),
      providesTags: ["User"],
    }),
    setPin: build.mutation({
      query: (body) => ({
        url: "/pin",
        method: "POST",
        body,
      }),
      invalidatesTags: ["User"],
    }),
    verifyPin: build.mutation({
      query: (body) => ({
        url: "/pin/verify",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useProfileQuery,
  useSetPinMutation,
  useVerifyPinMutation,
} = authApi;
