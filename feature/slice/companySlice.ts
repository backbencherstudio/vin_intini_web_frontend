import baseApiSlice from "./baseApi";

const companySlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    createCompany: builder.mutation({
      query: (data) => ({
        url: "/industry/create",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Company", "User", "subscription", "Post"],
    }),
    updateCompany: builder.mutation({
      query: (data) => ({
        url: "/industry/update",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Company", "User", "subscription", "Post"],
    }),
    followCompany: builder.mutation({
      query: ({ data, companyId }) => ({
        url: `/industry/follow/${companyId}`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Company", "User", "Post"],
    }),
    getCompany: builder.query({
      query: (companyId) => ({
        url: `/industry/show/${companyId}`,
        method: "GET",
      }),
      providesTags: ["Company","Post"],
    }),
  }),
});

export const { useCreateCompanyMutation, useGetCompanyQuery, useUpdateCompanyMutation, useFollowCompanyMutation } = companySlice;
