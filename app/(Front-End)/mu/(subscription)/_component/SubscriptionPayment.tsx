"use client";
import ButtonReuseable from "@/components/reusable/CustomButton";
import {
  useGetSubscriptionSinglePlansQuery,
  useSendSubscriptionOTPRequestMutation,
} from "@/feature/slice/subscriptionSlice";
import {
  CardCvcElement,
  CardExpiryElement,
  CardNumberElement,
  Elements,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import OrderSummary, {
  canBuyOnWeb,
  CheckoutPlan,
  formatUsd,
  PlanUnavailable,
  RenewalNotice,
} from "./OrderSummary";
import PaymentSkeleton from "./PaymentSkeleton";

const elementOptions = {
  style: {
    base: {
      fontSize: "14px",
      color: "#111827",
      fontFamily: "inherit",
      "::placeholder": {
        color: "#9ca3af",
      },
    },
    invalid: {
      color: "#ef4444",
    },
  },
};

const fieldClass =
  "w-full px-3.5 py-3 border border-borderColor rounded-lg bg-white focus-within:ring-1 focus-within:ring-primaryColor focus-within:border-primaryColor";

const CheckoutForm = ({ planDetails }: { planDetails: CheckoutPlan }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [errorMessage, setErrorMessage] = useState("");
  // The member already pays in the App Store / Google Play: where to manage that subscription.
  const [storeManageUrl, setStoreManageUrl] = useState<string | null>(null);
  // Covers the Stripe call too, not only the request to our API: no second tap while it runs.
  const [isSubmitting, setIsSubmitting] = useState(false);
  const route = useRouter();
  const pathName = usePathname();
  const [sendSubscriptionOTP] = useSendSubscriptionOTPRequestMutation();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!stripe || !elements || isSubmitting) {
      return;
    }

    const cardNumberElement = elements.getElement(CardNumberElement);
    if (!cardNumberElement) {
      return;
    }

    setErrorMessage("");
    setStoreManageUrl(null);
    setIsSubmitting(true);

    try {
      const { error, paymentMethod } = await stripe.createPaymentMethod({
        type: "card",
        card: cardNumberElement,
      });

      if (error) {
        setErrorMessage(error.message || "Please check your card details.");
        setIsSubmitting(false);
        return;
      }

      // Coming back to try another card keeps the code already emailed: no new email, no wait.
      const response = await sendSubscriptionOTP({
        plan_id: planDetails.id,
        checkout_type: "stripe",
      }).unwrap();

      const confirmQuery = new URLSearchParams({
        paymentMethodId: paymentMethod.id,
      });
      if (response?.data?.email) {
        confirmQuery.set("email", response.data.email);
      }
      if (response?.data?.already_sent) {
        confirmQuery.set("codeAlreadySent", "1");
      }
      if (response?.data?.resend_available_in) {
        confirmQuery.set("resendIn", String(response.data.resend_available_in));
      }
      route.push(`${pathName}/pymant-confirmation?${confirmQuery.toString()}`);
    } catch (err: any) {
      setErrorMessage(
        err?.data?.message ||
          err?.message ||
          "Something went wrong. Please try again.",
      );
      setStoreManageUrl(err?.data?.data?.manageUrl ?? null);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-12 lg:pb-30 px-4">
      <div className="grid grid-cols-1 h-full md:grid-cols-12 gap-12 items-start">
        {/* Left Side: Payment Form */}
        <div className="md:col-span-7">
          <h2 className="text-2xl font-semibold text-headerColor mb-3">
            Payment
          </h2>
          <div className="w-full h-px bg-borderColor mb-8" />

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-headerColor mb-2">
                Card Number
              </label>
              <div className={fieldClass}>
                <CardNumberElement
                  options={{
                    ...elementOptions,
                    showIcon: true,
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-headerColor mb-2">
                  Expiration Date
                </label>
                <div className={fieldClass}>
                  <CardExpiryElement options={elementOptions} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-headerColor mb-2">
                  CVC
                </label>
                <div className={fieldClass}>
                  <CardCvcElement options={elementOptions} />
                </div>
              </div>
            </div>

            <p className="text-sm text-gray-500 pt-1">
              Your card is stored securely by Stripe and used for automatic
              renewals.
            </p>

            {errorMessage && (
              <p className="text-sm text-red-500 font-medium">{errorMessage}</p>
            )}
            {storeManageUrl && (
              <a
                href={storeManageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-sm font-semibold text-primaryColor underline underline-offset-2"
              >
                {storeManageUrl.includes("play.google.com")
                  ? "Open Google Play subscriptions"
                  : "Open App Store subscriptions"}
              </a>
            )}

            <ButtonReuseable
              type="submit"
              disabled={!stripe || isSubmitting}
              title={
                isSubmitting
                  ? "Processing..."
                  : `Continue to pay ${formatUsd(planDetails.billing_rate)}`
              }
              className="w-full"
            />

            <RenewalNotice plan={planDetails} />

            <p className="text-sm text-grayColor1 leading-relaxed ">
              Your personal data will be used to process your order, support
              your experience throughout this website, and for other purposes
              described in our privacy policy.
            </p>
          </form>
        </div>

        {/* Right Side: Order Summary */}
        <OrderSummary
          plan={planDetails}
          className="md:col-span-5 bg-gray-50/50 h-full"
        />
      </div>
    </div>
  );
};

export default function SubscriptionPayment({ pymentId }) {
  const {
    data: planDetails,
    isLoading,
    isError,
  } = useGetSubscriptionSinglePlansQuery(pymentId);

  const plan: CheckoutPlan | undefined = planDetails?.data?.plan;
  // The backend sends the key of the Stripe account it charges: never fall back to another account's key.
  const stripePublicKey =
    planDetails?.data?.stripe_public_key || process.env.NEXT_PUBLIC_STRIPE_KEY;

  const stripePromise = useMemo(() => {
    return stripePublicKey ? loadStripe(stripePublicKey) : null;
  }, [stripePublicKey]);

  if (isLoading) {
    return <PaymentSkeleton />;
  }

  if (isError || !plan) {
    return (
      <PlanUnavailable message="This plan could not be found or is no longer offered." />
    );
  }

  if (!canBuyOnWeb(plan)) {
    return (
      <PlanUnavailable message="This plan will be available soon." />
    );
  }

  if (!stripePromise) {
    return (
      <PlanUnavailable message="Payments are temporarily unavailable. Please try again later." />
    );
  }

  return (
    <Elements stripe={stripePromise}>
      <CheckoutForm planDetails={plan} />
    </Elements>
  );
}
