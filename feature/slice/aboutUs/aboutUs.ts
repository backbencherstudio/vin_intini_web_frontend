import baseApiSlice from "../baseApi";

/** Public About Us data: only active rows, and empty lists for sections an admin turned off. */
export type PublicTeamMember = {
  name: string;
  title: string;
  bio: string;
  photo_url: string | null;
  /** Shown on its own above the home page team carousel (at most one member). */
  is_featured?: boolean;
};

export type PublicTestimonial = {
  name: string;
  title: string;
  location: string;
  review: string;
  rating: number;
  photo_url: string | null;
};

const AboutUsSlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAboutUs: builder.query({
      query: () => ({
        url: `/pages/about-us`,
        method: "GET",
      }),
    }),
    //privecy-policy
    getPrivecyPolicy: builder.query({
      query: () => ({
        url: `/pages/privacy-policy`,
        method: "GET",
      }),
    }),

    //terms-and-conditions
    getTermsAndConditions: builder.query({
      query: () => ({
        url: `/pages/terms-and-conditions`,
        method: "GET",
      }),
    }),

  }),
});

export const {
  useGetAboutUsQuery,

  useGetPrivecyPolicyQuery,

  useGetTermsAndConditionsQuery,
} = AboutUsSlice;
