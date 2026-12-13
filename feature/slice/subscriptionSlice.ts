import baseApiSlice from "./baseApi";

const subscriptionSlice = baseApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSubscriptionPlans: builder.query({
      query: (billingCycle) => ({
        url: `/plans`,
        method: "GET",
        params: {
          billing_cycle: billingCycle,
        },
      }),
    }),
    getSubscriptionSinglePlans: builder.query({
      query: (id) => ({
        url: `/plans/${id}`,
        method: "GET",
      }),
    }),
    sendSubscriptionOTPRequest: builder.mutation({
      query: (otpData) => ({
        url: "/subscriptions/send-otp",
        method: "POST",
        body: otpData,
      }),
    }),
    sendSubscriptionConfirmation: builder.mutation({
      query: (confirmationData) => ({
        url: "/subscriptions/create",
        method: "POST",
        body: confirmationData,
      }),
      invalidatesTags: [
        "User",
        "subscription",
        "Company",
        "Job",
        "UserJob",
        "Post",
        "publications",
      ],
    }),
    getSubscriptionStatus: builder.query({
      query: () => ({
        url: "/subscriptions/status",
        method: "GET",
      }),
      providesTags: ["subscription", "User"],
    }),
    cancelSubscription: builder.mutation({
      query: (subscriptionId: string | number) => ({
        url: `/subscriptions/${subscriptionId}/cancel`,
        method: "POST",
      }),
      invalidatesTags: ["subscription", "User"],
    }),
    resumeSubscription: builder.mutation({
      query: (subscriptionId: string | number) => ({
        url: `/subscriptions/${subscriptionId}/resume`,
        method: "POST",
      }),
      invalidatesTags: ["subscription", "User"],
    }),
    // The card a Stripe subscription renews with.
    getSubscriptionCard: builder.query({
      query: (subscriptionId: string | number) => ({
        url: `/subscriptions/${subscriptionId}/payment-method`,
        method: "GET",
      }),
      providesTags: ["subscription"],
    }),
    // Starts a card change: returns a SetupIntent client secret and the Stripe key to confirm it with.
    setupSubscriptionCard: builder.mutation({
      query: (subscriptionId: string | number) => ({
        url: `/subscriptions/${subscriptionId}/payment-method/setup`,
        method: "POST",
      }),
    }),
    // Uses the saved card from now on; an unpaid renewal is charged to it at once.
    updateSubscriptionCard: builder.mutation({
      query: ({
        subscriptionId,
        paymentMethod,
      }: {
        subscriptionId: string | number;
        paymentMethod: string;
      }) => ({
        url: `/subscriptions/${subscriptionId}/payment-method`,
        method: "POST",
        body: { payment_method: paymentMethod },
      }),
    }),
  }),
});

export const {
  useGetSubscriptionCardQuery,
  useSetupSubscriptionCardMutation,
  useUpdateSubscriptionCardMutation,
  useGetSubscriptionPlansQuery,
  useGetSubscriptionSinglePlansQuery,
  useSendSubscriptionOTPRequestMutation,
  useSendSubscriptionConfirmationMutation,
  useGetSubscriptionStatusQuery,
  useLazyGetSubscriptionStatusQuery,
  useCancelSubscriptionMutation,
  useResumeSubscriptionMutation,
} = subscriptionSlice;
