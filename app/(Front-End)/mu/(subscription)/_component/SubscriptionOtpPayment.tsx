"use client";
import ButtonReuseable from "@/components/reusable/CustomButton";
import RootDialog from "@/components/reusable/RootDialog";
import {
  useGetSubscriptionSinglePlansQuery,
  useLazyGetSubscriptionStatusQuery,
  useSendSubscriptionConfirmationMutation,
  useSendSubscriptionOTPRequestMutation,
} from "@/feature/slice/subscriptionSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { loadStripe } from "@stripe/stripe-js";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import OrderSummary, {
  CheckoutPlan,
  formatUsd,
  PlanUnavailable,
  RenewalNotice,
} from "./OrderSummary";
import PaymentSkeleton from "./PaymentSkeleton";
import { PaymentModalStatus, PaymentProcessModal } from "./PaymentProcessModal";

interface FormData {
  otp: string;
}

const STATUS_POLL_ATTEMPTS = 10;
const STATUS_POLL_INTERVAL_MS = 2000;
const DEFAULT_RESEND_SECONDS = 60;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The card or the bank refused: another try with the same card cannot help. */
class CardProblem extends Error {}

/** The bank approved it; our server just has not seen the paid subscription yet. */
class PaymentStillProcessing extends Error {}

export default function SubscriptionOtpPayment({
  paymentId,
}: {
  paymentId: string;
}) {
  const { data: planData, isLoading: isPlanLoading } =
    useGetSubscriptionSinglePlansQuery(paymentId);
  const planDetails: CheckoutPlan | undefined = planData?.data?.plan;
  const router = useRouter();
  const params = useSearchParams();
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [isVerified, setIsVerified] = useState(false);
  const [isProcessingOpen, setIsProcessingOpen] = useState(false);
  const [modalStatus, setModalStatus] = useState<PaymentModalStatus>("loading");
  const [modalError, setModalError] = useState("");
  const [isCardProblem, setIsCardProblem] = useState(false);
  const paymentMethodId = params?.get("paymentMethodId") as string;
  const otpEmailFromQuery = params?.get("email") || "";
  const codeAlreadySent = params?.get("codeAlreadySent") === "1";
  const [resendIn, setResendIn] = useState(
    Number(params?.get("resendIn")) || DEFAULT_RESEND_SECONDS,
  );
  const {
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: { otp: "" },
  });

  const [sendSubscriptionConfirmation, { isLoading: isSending }] =
    useSendSubscriptionConfirmationMutation();
  const [sendSubscriptionOTP, { isLoading: isResending }] =
    useSendSubscriptionOTPRequestMutation();
  const [fetchSubscriptionStatus] = useLazyGetSubscriptionStatusQuery();
  const [isConfirmingCard, setIsConfirmingCard] = useState(false);
  const isVerifying = isSending || isConfirmingCard;
  const stripePublicKey =
    planData?.data?.stripe_public_key || process.env.NEXT_PUBLIC_STRIPE_KEY;
  const { data: userProfile, refetch: refetchUserProfile } =
    useGetUserProfileQuery("");

  // A complimentary plan from an admin does not block buying: the paid plan replaces it.
  const subscription = userProfile?.subscription;
  const hasPaidPlan = Boolean(
    subscription?.is_subscribed && !subscription?.is_complimentary,
  );
  const hasComplimentaryPlan = Boolean(
    subscription?.is_subscribed && subscription?.is_complimentary,
  );

  const otpEmail = otpEmailFromQuery || userProfile?.user?.email || "";
  const hasCompany = Boolean(
    userProfile?.industry?.has_company || userProfile?.industry?.company?.id,
  );
  const planType = planDetails?.plan_type;
  const postPaymentHref =
    planType === "industry" && !hasCompany
      ? "/mu/create-company-page/"
      : "/mu/home";
  const cardPageHref = `/mu/subscription/${paymentId}`;

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const resetOtp = () => {
    setOtp(["", "", "", ""]);
    setValue("otp", "");
    document.getElementById("payment-otp-0")?.focus();
  };

  const handleOtpChange = (val: string, index: number) => {
    if (!/^\d?$/.test(val)) return;

    clearErrors("otp");
    setIsVerified(false);

    const updated = [...otp];
    updated[index] = val;
    setOtp(updated);
    setValue("otp", updated.join(""));

    if (val && index < 3) {
      document.getElementById(`payment-otp-${index + 1}`)?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 4);

    if (!pastedData) return;

    clearErrors("otp");
    setIsVerified(false);

    const updated = ["", "", "", ""];
    pastedData.split("").forEach((digit, idx) => {
      updated[idx] = digit;
    });

    setOtp(updated);
    setValue("otp", pastedData);

    const targetIdx = Math.min(pastedData.length, 4) - 1;
    if (targetIdx >= 0) {
      document.getElementById(`payment-otp-${targetIdx}`)?.focus();
    }
  };

  const handleResend = async () => {
    if (resendIn > 0 || isResending || !planDetails) return;

    try {
      const response = await sendSubscriptionOTP({
        plan_id: planDetails.id,
        checkout_type: "stripe",
        resend: true,
      }).unwrap();
      toast.success(`We sent a new code to ${otpEmail || "your email"}.`);
      setResendIn(
        Number(response?.data?.resend_available_in) || DEFAULT_RESEND_SECONDS,
      );
      clearErrors("otp");
      resetOtp();
    } catch (err: any) {
      const waitSeconds = Number(err?.data?.data?.resend_available_in);
      if (waitSeconds > 0) {
        setResendIn(waitSeconds);
      }
      toast.error(err?.data?.message || "We could not send a new code.");
    }
  };

  /**
   * The bank asked for 3D Secure: show its check, then wait for the server to see the paid
   * subscription.
   */
  const completeCardAuthentication = async (clientSecret: string) => {
    if (!stripePublicKey) {
      throw new Error("Payment could not be confirmed. Please try again.");
    }

    setIsConfirmingCard(true);
    try {
      const stripe = await loadStripe(stripePublicKey);
      if (!stripe) {
        throw new Error("Payment could not be confirmed. Please try again.");
      }

      // The processing dialog blocks clicks outside it, which would block the bank's check too.
      setIsProcessingOpen(false);
      const { error, paymentIntent } = await stripe
        .confirmCardPayment(clientSecret)
        .finally(() => setIsProcessingOpen(true));
      if (error) {
        throw new CardProblem(
          error.message || "Your bank did not approve this payment.",
        );
      }
      if (
        paymentIntent?.status !== "succeeded" &&
        paymentIntent?.status !== "processing"
      ) {
        throw new CardProblem("Your bank did not approve this payment.");
      }

      for (let attempt = 0; attempt < STATUS_POLL_ATTEMPTS; attempt++) {
        const status = await fetchSubscriptionStatus(undefined)
          .unwrap()
          .catch(() => null);
        if (status?.data?.isActive) {
          return;
        }
        await wait(STATUS_POLL_INTERVAL_MS);
      }

      throw new PaymentStillProcessing();
    } finally {
      setIsConfirmingCard(false);
    }
  };

  const showFailure = (message: string, cardProblem: boolean) => {
    setModalError(message);
    setIsCardProblem(cardProblem);
    setModalStatus("error");
    setIsProcessingOpen(true);
  };

  const handlePaymentSubmit = async (data: FormData) => {
    if (!planDetails) return;

    if (data.otp.length !== 4) {
      setError("otp", {
        type: "manual",
        message: "Please enter a complete 4-digit code.",
      });
      return;
    }

    setModalStatus("loading");
    setIsProcessingOpen(true);

    try {
      const response = await sendSubscriptionConfirmation({
        plan_id: planDetails.id,
        otp: data.otp,
        payment_method: paymentMethodId,
        checkout_type: "stripe",
      }).unwrap();

      const clientSecret = response?.data?.payment_intent_client_secret;
      if (response?.data?.requires_action && clientSecret) {
        await completeCardAuthentication(clientSecret);
      }

      try {
        localStorage.setItem(
          "mu_user_tier",
          planType === "industry" ? "industry" : "premium",
        );
      } catch {
        // ignore
      }

      await refetchUserProfile().catch(() => {});
      router.refresh();
      setIsVerified(true);
    } catch (err: any) {
      if (err instanceof PaymentStillProcessing) {
        setModalStatus("pending");
        return;
      }

      // The bank's check failed: the code was used up, so a new one comes with the next card.
      if (err instanceof CardProblem) {
        showFailure(err.message, true);
        return;
      }

      const httpStatus = err?.status;
      const message =
        err?.data?.message || err?.message || "The payment did not go through.";

      // A wrong, expired or used-up code: fix it on the page, nothing was charged.
      if (httpStatus === 400 || httpStatus === 429) {
        setIsProcessingOpen(false);
        setError("otp", { type: "manual", message });
        if (err?.data?.data?.can_resend_otp) {
          setResendIn(0);
        }
        return;
      }

      showFailure(message, err?.data?.data?.reason === "card_declined");
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    if (e.key === "Backspace") {
      if (!otp[index] && index > 0) {
        e.preventDefault();
        const newOtp = [...otp];
        newOtp[index - 1] = "";
        setOtp(newOtp);
        document.getElementById(`payment-otp-${index - 1}`)?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      document.getElementById(`payment-otp-${index - 1}`)?.focus();
    } else if (e.key === "ArrowRight" && index < otp.length - 1) {
      e.preventDefault();
      document.getElementById(`payment-otp-${index + 1}`)?.focus();
    }
  };

  if (isPlanLoading) {
    return <PaymentSkeleton />;
  }

  if (!planDetails) {
    return (
      <PlanUnavailable message="This plan could not be found or is no longer offered." />
    );
  }

  if (!paymentMethodId) {
    return (
      <PlanUnavailable message="Your card details are missing. Please start the checkout again." />
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto py-12 px-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
        {/* Left Side: OTP Verification */}
        <div className="md:col-span-7">
          <h2 className="text-2xl font-semibold text-headerColor mb-3">
            Payment
          </h2>
          <div className="w-full h-px bg-borderColor mb-8" />

          <div className="space-y-6 text-center">
            <div className="space-y-1.5">
              <p className="text-sm md:text-base lg:text-lg font-medium text-headerColor">
                Enter your 4-digit code to confirm this payment
              </p>
              {otpEmail && (
                <p className="text-xs sm:text-sm text-grayColor1">
                  {codeAlreadySent
                    ? "Use the code we already sent to "
                    : "We've sent a 4-digit verification code to "}
                  <span className="font-semibold text-headerColor">
                    {otpEmail}
                  </span>
                </p>
              )}
            </div>

            {/* OTP Input Fields */}
            <div className="w-full flex justify-center items-center flex-col mb-10">
              <div className="flex items-center gap-3">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    id={`payment-otp-${index}`}
                    value={digit}
                    maxLength={1}
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    onChange={(e) => handleOtpChange(e.target.value, index)}
                    onPaste={handlePaste}
                    className={`w-12 h-14 bg-white border text-center text-lg font-semibold rounded-xl outline-none transition-all ${
                      errors.otp
                        ? "border-redColor text-redColor ring-1 ring-redColor"
                        : isVerified
                          ? "border-lightGreenColor2 text-headerColor ring-lightGreenColor2/20"
                          : "border-borderColor text-headerColor focus:border-lightGreenColor2 focus:ring-1 focus:ring-lightGreenColor2"
                    }`}
                  />
                ))}
              </div>

              {isVerified && !errors.otp && (
                <div className="flex items-center gap-1.5 mt-4 text-lightGreenColor2 text-sm font-medium">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  <span>Verified</span>
                </div>
              )}

              {errors.otp && (
                <p className="mt-2 text-sm text-redColor font-medium">
                  {errors.otp.message}
                </p>
              )}

              <p className="mt-4 text-sm text-grayColor1">
                Didn&apos;t get the code?{" "}
                {resendIn > 0 ? (
                  <span>Resend in {resendIn}s</span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={isResending}
                    className="font-semibold text-primaryColor hover:underline disabled:opacity-60 cursor-pointer"
                  >
                    {isResending ? "Sending..." : "Resend code"}
                  </button>
                )}
              </p>
            </div>

            {hasComplimentaryPlan && (
              <p className="text-sm text-grayColor1">
                Your complimentary plan will be replaced by this paid plan.
              </p>
            )}

            <ButtonReuseable
              type="button"
              onClick={handleSubmit(handlePaymentSubmit)}
              disabled={isVerifying || hasPaidPlan}
              loading={isVerifying}
              sendingMsg={"Processing your payment..."}
              title={
                hasPaidPlan
                  ? "Already Subscribed"
                  : `Pay ${formatUsd(planDetails.billing_rate)}`
              }
              className="w-full"
            />

            <button
              type="button"
              onClick={() => router.push(cardPageHref)}
              className="text-sm text-grayColor1 hover:text-headerColor hover:underline cursor-pointer"
            >
              Use a different card
            </button>

            <RenewalNotice plan={planDetails} />

            <p className="text-sm text-grayColor1 leading-relaxed pt-2">
              Your personal data will be used to process your order, support
              your experience throughout this website, and for other purposes
              described in our privacy policy.
            </p>
          </div>
        </div>

        {/* Right Side: Order Summary */}
        <OrderSummary
          plan={planDetails}
          className="md:col-span-5 bg-bgLightColor"
        />
      </div>

      <RootDialog
        open={isProcessingOpen}
        setOpen={(nextOpen) => {
          if (!nextOpen && (isVerified || modalStatus === "pending")) {
            window.location.assign(postPaymentHref);
            return;
          }
          setIsProcessingOpen(nextOpen);
        }}
        ariaLabel="Payment Process"
        ariaDescription="Payment status notification"
      >
        <PaymentProcessModal
          status={modalStatus}
          isSuccess={isVerified}
          planType={planType}
          hasCompany={hasCompany}
          errorMessage={modalError}
          onUseDifferentCard={
            isCardProblem ? () => router.push(cardPageHref) : undefined
          }
          onClose={() => setIsProcessingOpen(false)}
        />
      </RootDialog>
    </div>
  );
}
