"use client";

import {
  useSetupSubscriptionCardMutation,
  useUpdateSubscriptionCardMutation,
} from "@/feature/slice/subscriptionSlice";
import {
  CardCvcElement,
  CardExpiryElement,
  CardNumberElement,
  Elements,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { CreditCard, Loader2, Lock } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

const elementOptions = {
  style: {
    base: {
      fontSize: "14px",
      color: "#111827",
      fontFamily: "inherit",
      "::placeholder": { color: "#9ca3af" },
    },
    invalid: { color: "#ef4444" },
  },
};

const fieldClass =
  "w-full px-3.5 py-3 border border-borderColor rounded-lg bg-white focus-within:ring-1 focus-within:ring-primaryColor focus-within:border-primaryColor";

type CardFormProps = {
  subscriptionId: string | number;
  clientSecret: string;
  chargesNow: boolean;
  onCancel: () => void;
  onDone: () => void;
  /** A SetupIntent is used up once it succeeds: ask for a fresh one before another card is tried. */
  onNeedNewSetup: () => void;
};

const CardForm = ({
  subscriptionId,
  clientSecret,
  chargesNow,
  onCancel,
  onDone,
  onNeedNewSetup,
}: CardFormProps) => {
  const stripe = useStripe();
  const elements = useElements();
  const [updateCard] = useUpdateSubscriptionCardMutation();
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cardNumber = elements?.getElement(CardNumberElement);
    if (!stripe || !cardNumber || isSubmitting) return;

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      // Saves the card on the member's Stripe customer; runs 3D Secure here if the bank asks.
      const { error, setupIntent } = await stripe.confirmCardSetup(clientSecret, {
        payment_method: { card: cardNumber },
      });
      if (error || !setupIntent?.payment_method) {
        setErrorMessage(error?.message || "Please check your card details.");
        return;
      }

      const paymentMethod =
        typeof setupIntent.payment_method === "string"
          ? setupIntent.payment_method
          : setupIntent.payment_method.id;

      let res = await updateCard({ subscriptionId, paymentMethod }).unwrap();

      // The unpaid renewal needs the bank's confirmation: finish it, then let the server record it.
      if (res?.data?.status === "requires_action") {
        const confirmation = await stripe.confirmCardPayment(
          res.data.payment_intent_client_secret,
        );
        if (confirmation.error) {
          setErrorMessage(
            confirmation.error.message ||
              "Your bank did not confirm the payment. Please try again.",
          );
          onNeedNewSetup();
          return;
        }
        res = await updateCard({ subscriptionId, paymentMethod }).unwrap();
      }

      toast.success(res?.message || "Your card was updated.");
      onDone();
    } catch (err: any) {
      setErrorMessage(
        err?.data?.message || "We could not update your card. Please try again.",
      );
      onNeedNewSetup();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-headerColor mb-2">
          Card Number
        </label>
        <div className={fieldClass}>
          <CardNumberElement options={{ ...elementOptions, showIcon: true }} />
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

      {errorMessage && (
        <p role="alert" className="text-sm text-redColor">
          {errorMessage}
        </p>
      )}

      <p className="flex items-start gap-1.5 text-xs text-descriptionColor">
        <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        {chargesNow
          ? "Your unpaid renewal will be charged to this card right away, and future renewals too."
          : "Your future renewals will be charged to this card. Nothing is charged now."}
      </p>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="rounded-full border border-borderColor px-4 py-2 text-sm font-semibold text-headerColor hover:bg-bgColor transition-colors cursor-pointer disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || isSubmitting}
          className="rounded-full bg-primaryColor px-5 py-2 text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer inline-flex items-center gap-2"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {isSubmitting ? "Saving..." : chargesNow ? "Save and pay" : "Save card"}
        </button>
      </div>
    </form>
  );
};

type UpdateCardModalProps = {
  subscriptionId: string | number;
  /** A renewal is unpaid: saving the card also pays it. */
  chargesNow: boolean;
  onClose: () => void;
  onDone: () => void;
};

export default function UpdateCardModal({
  subscriptionId,
  chargesNow,
  onClose,
  onDone,
}: UpdateCardModalProps) {
  const [setupCard] = useSetupSubscriptionCardMutation();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [stripePromise, setStripePromise] = useState<Promise<Stripe | null> | null>(null);
  const [loadError, setLoadError] = useState("");

  const startSetup = useCallback(async () => {
    try {
      const res = await setupCard(subscriptionId).unwrap();
      const key = res?.data?.stripe_public_key;
      if (!key || !res?.data?.client_secret) {
        setLoadError("Card updates are temporarily unavailable. Please try again later.");
        return;
      }
      setStripePromise((current) => current ?? loadStripe(key));
      setClientSecret(res.data.client_secret);
    } catch (err: any) {
      setLoadError(err?.data?.message || "We could not start the card update. Please try again.");
    }
  }, [setupCard, subscriptionId]);

  useEffect(() => {
    startSetup();
  }, [startSetup]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-card-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-borderColor space-y-4">
        <div className="flex items-center gap-3">
          <CreditCard className="w-6 h-6 text-primaryColor shrink-0" />
          <h3 id="update-card-title" className="text-lg font-bold text-headerColor">
            {chargesNow ? "Update card and pay" : "Update card"}
          </h3>
        </div>

        {loadError ? (
          <div className="space-y-4">
            <p className="text-sm text-redColor">{loadError}</p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-borderColor px-4 py-2 text-sm font-semibold text-headerColor hover:bg-bgColor transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : !clientSecret || !stripePromise ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-descriptionColor">
            <Loader2 className="w-5 h-5 animate-spin text-primaryColor" />
            Loading...
          </div>
        ) : (
          <Elements stripe={stripePromise}>
            <CardForm
              subscriptionId={subscriptionId}
              clientSecret={clientSecret}
              chargesNow={chargesNow}
              onCancel={onClose}
              onDone={onDone}
              onNeedNewSetup={startSetup}
            />
          </Elements>
        )}
      </div>
    </div>
  );
}
