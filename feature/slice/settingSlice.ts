import baseApiSlice from "./baseApi";

const settingSlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    generalSettingUpdate: builder.mutation({
      query: ({ data }) => ({
        url: "/profile/update",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["User"],
    }),
    generalPrivacySettingUpdate: builder.mutation({
      query: ({ data }) => ({
        url: "/user/privacy-settings",
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["User"],
    }),
    getAllStates: builder.query({
      query: () => ({
        url: "/states",
        method: "GET",
      }),
      providesTags: ["User"],
    }),
    getAllBilingHistory: builder.query({
      query: (params) => {
        if (!params) {
          return {
            url: "/billing-history",
            method: "GET",
          };
        }
        if (typeof params === "string") {
          return {
            url: `/billing-history?type=${params}`,
            method: "GET",
          };
        }
        return {
          url: "/billing-history",
          method: "GET",
          params,
        };
      },
      providesTags: ["User"],
    }),
    // Stripe's receipt links are fetched on demand: they are not stored and may change.
    getBillingReceipt: builder.query<{ success: boolean; data: { url: string } }, number>({
      query: (transactionId) => ({
        url: `/billing-history/${transactionId}/receipt`,
        method: "GET",
      }),
      keepUnusedDataFor: 0,
    }),
  }),
});

export const {
  useGeneralSettingUpdateMutation,
  useGeneralPrivacySettingUpdateMutation,
  useGetAllStatesQuery,
  useGetAllBilingHistoryQuery,
  useLazyGetBillingReceiptQuery,
} = settingSlice;
