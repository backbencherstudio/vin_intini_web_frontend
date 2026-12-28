import baseApiSlice from "../baseApi";

const jobSlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getJobs: builder.query<any, any | void>({
      query: (params) => ({
        url: `/industry/my-job-posts`,
        method: "GET",
        params,
      }),
      providesTags: ["Job"],
    }),
    getJobsArchive: builder.query<any, any | void>({
      query: (params) => ({
        url: `/industry/my-archived-job-posts`,
        method: "GET",
        params,
      }),
      providesTags: ["Job"],
    }),
    getJobCountByCity: builder.query({
      query: (params) => ({
        url: `/industry/jobs-count-by-state`,
        method: "GET",
        params,
      }),
    }),
    getStateByJobOffering: builder.query({
      query: (params) => ({
        url: `/industry/jobs-by-state-offering`,
        method: "GET",
        params,
      }),
      providesTags: ["UserJob"],
    }),
    getStateByCity: builder.query({
      query: (code) => ({
        url: `/states/${code}/cities`,
        method: "GET",
      }),
      providesTags: ["Job"],
    }),
    getRecruiterDashboardData: builder.query({
      query: () => ({
        url: `/industry/recruiter-dashboard`,
        method: "GET",
      }),
      providesTags: ["Job"],
    }),
    getRecruiterActivityFeed: builder.query({
      query: (params: { page?: number; per_page?: number } = {}) => ({
        url: `/industry/recruiter-dashboard/activity-feed`,
        method: "GET",
        params,
      }),
      providesTags: ["Job"],
    }),
    getJobDetails: builder.query({
      query: (id) => ({
        url: `/industry/job-post/${id}`,
        method: "GET",
      }),
      providesTags: ["Job", "UserJob"],
    }),
    getJobApplicants: builder.query({
      query: ({ applicantId, status }) => ({
        url: `/industry/job-applications/${applicantId}`,
        method: "GET",
        params: status ? { status } : {},
      }),
      providesTags: ["Job"],
    }),
    getAllJobApplicants: builder.query<any, any>({
      query: (arg) => {
        const id = typeof arg === "object" ? arg.id : arg;
        const params = typeof arg === "object" ? arg.params : undefined;
        return {
          url: `/industry/job-post/${id}/applicants`,
          method: "GET",
          params,
        };
      },
      providesTags: ["Job"],
    }),
    CreateJobs: builder.mutation({
      query: (data) => ({
        url: `/industry/job-post/create`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Job", "UserJob"],
    }),
    statusUpdateForJobs: builder.mutation({
      query: ({ data, id }) => ({
        url: `/industry/job-post/${id}/status`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["Job", "UserJob"],
    }),
    statusUpdateForApplicants: builder.mutation({
      query: ({ data, application_id }) => ({
        url: `/industry/job-application/${application_id}/status`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["Job", "UserJob"],
    }),
    UpdateJobs: builder.mutation({
      query: ({ data, id }) => ({
        url: `/industry/job-post/${id}/update`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Job", "UserJob"],
    }),
    DeleteJobs: builder.mutation({
      query: (id) => ({
        url: `/industry/job-post/${id}/delete`,
        method: "DELETE",
      }),
      invalidatesTags: ["Job", "UserJob"],
    }),
  }),
});

export const {
  useGetJobsQuery,
  useGetJobsArchiveQuery,
  useGetJobCountByCityQuery,
  useGetStateByJobOfferingQuery,
  useGetRecruiterDashboardDataQuery,
  useGetRecruiterActivityFeedQuery,
  useGetJobDetailsQuery,
  useCreateJobsMutation,
  useGetAllJobApplicantsQuery,
  useGetJobApplicantsQuery,
  useStatusUpdateForApplicantsMutation,
  useStatusUpdateForJobsMutation,
  useGetStateByCityQuery,
  useUpdateJobsMutation,
  useDeleteJobsMutation,
} = jobSlice;
