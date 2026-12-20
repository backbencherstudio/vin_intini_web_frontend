import baseApiSlice from "../baseApi";

const acadamiaSlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAcademia: builder.query({
      query: () => ({
        url: `/states`,
        method: "GET",
      }),
      providesTags: ["state"],
    }),
    getAcademiaByState: builder.query({
      query: (id) => ({
        url: `/states/${id}`,
        method: "GET",
      }),
      providesTags: ["state", "postBaccalaureatePrograms"],
    }),
    getUndergradGradPrograms: builder.query({
      query: ({ id, limit, page, searchItem, degree, sort }) => ({
        url: `/states/${id}/universities?per_page=${limit}&page=${page}&search=${searchItem}${degree ? `&degree=${degree}` : ""}${sort ? `&sort=${sort}` : ""}`,
        method: "GET",
      }),
    }),
    getPostBaccalaureatePrograms: builder.query({
      query: ({ id, limit, page, searchItem, search, category, categories, sort }) => {
        const resolvedSearch = searchItem ?? search;
        return {
          url: `/states/${id}/post-baccalaureate-programs`,
          method: "GET",
          params: {
            limit,
            page,
            ...(resolvedSearch ? { search: resolvedSearch } : {}),
            ...(categories ? { categories } : category ? { category } : {}),
            ...(sort ? { sort } : {}),
          },
        };
      },
      providesTags: ["postBaccalaureatePrograms", "postBaccalaureateCategories"],
    }),
    getResidencies: builder.query({
      query: ({ id, limit, page, searchItem, degree, sort }) => ({
        url: `/states/${id}/residencies?limit=${limit}&page=${page}&search=${searchItem}${degree ? `&degree=${degree}` : ""}${sort ? `&sort=${sort}` : ""}`,
        method: "GET",
      }),
    }),
    getHospitals: builder.query({
      query: ({ id, type, limit, page, sort }) => ({
        url: `/states/${id}/facilities?type=${type}&limit=${limit}&page=${page}${sort ? `&sort=${sort}` : ""}`,
        method: "GET",
      }),
    }),
    getEmployments: builder.query({
      query: ({ id, perPage, page, sort }) => ({
        url: `/states/${id}/jobs?per_page=${perPage}&page=${page}${sort ? `&sort=${sort}` : ""}`,
        method: "GET",
      }),
    }),
  }),
});

export const {
  useGetAcademiaQuery,
  useGetUndergradGradProgramsQuery,
  useGetPostBaccalaureateProgramsQuery,
  useGetResidenciesQuery,
  useGetHospitalsQuery,
  useGetAcademiaByStateQuery,
  useGetEmploymentsQuery,
} = acadamiaSlice;
