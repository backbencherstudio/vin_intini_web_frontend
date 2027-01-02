import { ProfileViewersResponse } from "@/lib/type";
import baseApiSlice from "../baseApi";

const userSlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getMyProfile: builder.query({
      query: () => ({
        url: "/profile",
        method: "GET",
      }),
      providesTags: ["User"],
    }),
    getUserProfile: builder.query({
      query: () => ({
        url: "/me",
        method: "GET",
      }),
      serializeQueryArgs: () => "userProfile",
      providesTags: ["User"],
    }),
    getInstitution: builder.query({
      query: () => ({
        url: "/institution-suggestions",
        method: "GET",
      }),
      providesTags: ["User"],
    }),
    getProfileById: builder.query({
      query: (id) => ({
        url: `/profile/${id}`,
        method: "GET",
      }),
      providesTags: ["User", "connect", "follow"],
    }),
    profileSetup: builder.mutation({
      query: (payload) => ({
        url: "/setup-profile",
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["User"],
    }),
    profileAboutUpdate: builder.mutation({
      query: (payload) => ({
        url: "/profile/update",
        method: "PUT",
        body: payload,
      }),
      invalidatesTags: ["User"],
    }),
    profileImageUpdate: builder.mutation({
      query: (payload) => ({
        url: "/profile/images",
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["User"],
    }),
    // Records that the member opened this profile page. Deliberately invalidates
    // nothing: it must not trigger refetches that would look like more visits.
    recordProfileView: builder.mutation<{ success: boolean }, string>({
      query: (username) => ({
        url: `/profile/${encodeURIComponent(username)}/view`,
        method: "POST",
      }),
    }),
    // Who viewed your profile. Pages are merged into one list per page size,
    // so "Show more" appends and the small profile card keeps its own cache.
    getProfileViewers: builder.query<
      ProfileViewersResponse,
      { page?: number; per_page?: number; days?: number }
    >({
      // Without `days` the server picks the member's longest period.
      query: ({ page = 1, per_page = 20, days }) => ({
        url: `/profile-viewers?page=${page}&per_page=${per_page}${days ? `&days=${days}` : ""}`,
        method: "GET",
      }),
      serializeQueryArgs: ({ queryArgs }) =>
        `profileViewers-${queryArgs?.per_page ?? 20}-${queryArgs?.days ?? "default"}`,
      merge: (cache, incoming, { arg }) => {
        if ((arg?.page ?? 1) === 1) {
          return incoming;
        }
        const known = new Set(cache.data.viewers.map((viewer) => viewer.key));
        cache.data.viewers.push(
          ...incoming.data.viewers.filter((viewer) => !known.has(viewer.key)),
        );
        cache.data.page = incoming.data.page;
        cache.data.has_more = incoming.data.has_more;
        cache.data.total_viewers = incoming.data.total_viewers;
        cache.data.can_view_viewers = incoming.data.can_view_viewers;
      },
      forceRefetch: ({ currentArg, previousArg }) =>
        currentArg?.page !== previousArg?.page,
      providesTags: ["User"],
    }),
  }),
});

export const {
  useGetUserProfileQuery,
  useGetMyProfileQuery,
  useGetInstitutionQuery,
  useGetProfileByIdQuery,
  useProfileSetupMutation,
  useProfileAboutUpdateMutation,
  useProfileImageUpdateMutation,
  useGetProfileViewersQuery,
  useRecordProfileViewMutation,
} = userSlice;
