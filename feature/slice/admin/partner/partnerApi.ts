import baseApiSlice from "../../baseApi";
import type {
  GetPartnerDetailResponse,
  GetPartnersParams,
  GetPartnersResponse,
  TogglePartnerPauseResponse,
} from "./partnerTypes";

const partnerApi = baseApiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAdminPartners: builder.query<GetPartnersResponse, GetPartnersParams | void>({
      query: (params) => ({
        url: "/admin/partners",
        method: "GET",
        params: params ? params.query : undefined,
      }),
      providesTags: ["partner"],
    }),
    getAdminPartnerById: builder.query<GetPartnerDetailResponse, number | string>({
      query: (id) => ({ url: `/admin/partners/${id}`, method: "GET" }),
      providesTags: ["partner"],
    }),
    toggleAdminPartnerPause: builder.mutation<
      TogglePartnerPauseResponse,
      { id: number | string; is_paused: boolean }
    >({
      query: ({ id, is_paused }) => ({
        url: `/admin/partners/${id}/toggle-pause`,
        method: "POST",
        body: { is_paused },
      }),
      // A paused company shows as removed on its reports.
      invalidatesTags: ["partner", "userReports"],
    }),
  }),
});

export const {
  useGetAdminPartnersQuery,
  useGetAdminPartnerByIdQuery,
  useToggleAdminPartnerPauseMutation,
} = partnerApi;

export * from "./partnerTypes";
export default partnerApi;
