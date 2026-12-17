import baseApiSlice from "../../baseApi";

export type AdminPageSlug = "about-us" | "privacy-policy" | "terms-and-conditions";
/** About Us sections an admin can hide from the website as a whole. */
export type AdminToggleableSection =
  | "team"
  | "testimonials"
  | "videos"
  | "faqs"
  | "leading_institutions";
export interface AdminPageContent {
  title: string;
  content: string | null;
  core_values?: { vision?: string; mission?: string; strategy?: string };
  founder?: {
    name?: string;
    designation?: string;
    bio?: string;
    signature?: string;
    photo_url?: string;
    image_url?: string;
    photo?: string;
  };
  team?: unknown[];
  videos?: unknown[];
  faqs?: unknown[];
  leading_institutions?: unknown[];
  testimonials?: unknown[];
  section_settings?: Partial<Record<AdminToggleableSection, boolean>>;
  [key: string]: unknown;
}

export type AdminPageUpload = { fieldName: string; file: File };

/** The multipart body for PUT /admin/pages/{slug}, sent as POST with _method=PUT. */
export function buildAdminPageFormData(
  body: Partial<AdminPageContent>,
  founderPhoto?: File,
  uploads: AdminPageUpload[] = [],
): FormData {
  const formData = new FormData();
  Object.entries(body).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      // FormData cannot carry an empty array; an empty value tells the API the list was cleared.
      if (value.length === 0) {
        formData.append(key, "");
        return;
      }
      value.forEach((row, index) => {
        if (typeof row !== "object" || row === null) {
          formData.append(`${key}[${index}]`, String(row));
          return;
        }
        Object.entries(row).forEach(([field, fieldValue]) => {
          if (fieldValue === undefined || fieldValue === null) return;
          formData.append(
            `${key}[${index}][${field}]`,
            typeof fieldValue === "boolean"
              ? (fieldValue ? "1" : "0")
              : typeof fieldValue === "object"
                ? JSON.stringify(fieldValue)
                : String(fieldValue),
          );
        });
      });
      return;
    }
    if (typeof value === "object") {
      // Flat maps such as section_settings go as key[field] so the API receives an array.
      Object.entries(value as Record<string, unknown>).forEach(([field, fieldValue]) => {
        if (fieldValue === undefined || fieldValue === null) return;
        formData.append(
          `${key}[${field}]`,
          typeof fieldValue === "boolean" ? (fieldValue ? "1" : "0") : String(fieldValue),
        );
      });
      return;
    }
    formData.append(key, String(value));
  });
  if (founderPhoto) formData.append("founder_photo", founderPhoto);
  uploads.forEach(({ fieldName, file }) => formData.append(fieldName, file));
  formData.append("_method", "PUT");
  return formData;
}

export const adminPagesApi = baseApiSlice.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAdminPage: builder.query<{ success: boolean; data: AdminPageContent }, AdminPageSlug>({
      query: (slug) => `/admin/pages/${slug}`,
      providesTags: (_result, _error, slug) => [{ type: "adminPage", id: slug }],
    }),
    updateAdminPage: builder.mutation<
      { success: boolean; data?: AdminPageContent; message?: string },
      {
        slug: AdminPageSlug;
        body: Partial<AdminPageContent> & Pick<AdminPageContent, "title" | "content">;
        founderPhoto?: File;
        uploads?: AdminPageUpload[];
      }
    >({
      query: ({ slug, body, founderPhoto, uploads = [] }) => {
        if (!founderPhoto && uploads.length === 0) {
          return { url: `/admin/pages/${slug}`, method: "PUT", body };
        }

        const formData = buildAdminPageFormData(body, founderPhoto, uploads);
        return { url: `/admin/pages/${slug}`, method: "POST", body: formData };
      },
      invalidatesTags: (_result, _error, { slug }) => [{ type: "adminPage", id: slug }],
    }),
  }),
});

export const { useGetAdminPageQuery, useUpdateAdminPageMutation } = adminPagesApi;
