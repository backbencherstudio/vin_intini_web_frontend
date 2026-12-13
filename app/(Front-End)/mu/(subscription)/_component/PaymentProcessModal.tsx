import { HiBadgeCheck } from "react-icons/hi";

export type PaymentModalStatus = "loading" | "error" | "pending";

export const PaymentProcessModal = ({
  status,
  onClose,
  isSuccess,
  planType,
  hasCompany = false,
  errorMessage,
  onUseDifferentCard,
}: {
  status: PaymentModalStatus;
  onClose: () => void;
  isSuccess: boolean;
  planType?: string;
  hasCompany?: boolean;
  /** Why it failed, in words for the member (the bank's reason when there is one). */
  errorMessage?: string;
  /** Shown when the card itself was the problem: retrying the same card cannot help. */
  onUseDifferentCard?: () => void;
}) => {
  const isIndustryWithoutCompany = planType === "industry" && !hasCompany;

  const handleHardNavigate = (href: string) => {
    if (typeof window !== "undefined") {
      window.location.assign(href);
    }
  };

  return (
    <div className="p-6 relative text-center">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-borderColor/40 pb-3">
        <h3 className="text-base font-semibold text-headerColor">
          Payment Process
        </h3>
      </div>

      {/* Body: Success */}
      {isSuccess ? (
        <div className="py-10 flex flex-col items-center justify-center">
          <div className="relative mb-4">
            <HiBadgeCheck className="w-16 h-16 text-lightGreenColor2" />
          </div>
          <p className="text-base text-lightGreenColor2 font-semibold mb-2">
            Congratulations! Your Payment Process is Successful.
          </p>
          <p className="text-xs text-grayColor1 mb-6">
            {planType === "industry"
              ? "Your Industry Pro plan is now active."
              : "Your subscription is now active."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {isIndustryWithoutCompany ? (
              <>
                <button
                  type="button"
                  onClick={() => handleHardNavigate("/mu/create-company-page/")}
                  className="px-4 py-2 bg-primaryColor hover:bg-primaryColor/90 rounded-md text-white text-sm font-medium transition cursor-pointer"
                >
                  Create Company Page
                </button>
                <button
                  type="button"
                  onClick={() => handleHardNavigate("/mu/home")}
                  className="px-4 py-2 border border-borderColor hover:bg-gray-50 rounded-md text-headerColor text-sm font-medium transition cursor-pointer"
                >
                  Go to Home
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleHardNavigate("/mu/home")}
                className="px-4 py-2 bg-buttonColor hover:opacity-95 rounded-md text-whiteColor text-sm font-medium transition cursor-pointer"
              >
                Go to Home
              </button>
            )}
          </div>
        </div>
      ) : status === "pending" ? (
        <div className="py-10 flex flex-col items-center justify-center">
          <p className="text-base font-semibold text-headerColor mb-2">
            Your payment was approved
          </p>
          <p className="text-sm text-grayColor1 mb-6 max-w-sm">
            We&apos;re finishing setting up your plan. It usually takes less
            than a minute, and we&apos;ll email you when it&apos;s active.
            Please don&apos;t pay again.
          </p>
          <button
            type="button"
            onClick={() => handleHardNavigate("/mu/home")}
            className="px-4 py-2 bg-buttonColor hover:opacity-95 rounded-md text-whiteColor text-sm font-medium transition cursor-pointer"
          >
            Go to Home
          </button>
        </div>
      ) : status === "loading" ? (
        <div className="py-12 flex flex-col items-center justify-center">
          <div className="relative w-14 h-14 mb-6">
            <svg
              className="animate-spin w-full h-full text-emerald-500"
              viewBox="0 0 50 50"
            >
              <circle
                className="opacity-20"
                cx="25"
                cy="25"
                r="20"
                stroke="currentColor"
                strokeWidth={5}
                fill="none"
              />
              <path
                className="opacity-80"
                fill="currentColor"
                d="M25 5 a 20 20 0 0 1 20 20 h -5 a 15 15 0 0 0 -15 -15 z"
              />
            </svg>
          </div>
          <p className="text-sm text-grayColor1 font-medium">
            Waiting For Payment Process
          </p>
        </div>
      ) : (
        /* Body: Failed Error State */
        <div className="py-10 flex flex-col items-center justify-center">
          <svg
            className="w-16 h-16 text-gray-400 mb-6 stroke-[1.5]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M16 16s-1.5-2-4-2-4 2-4 2" strokeLinecap="round" />
            <line
              x1="9"
              y1="9"
              x2="9.01"
              y2="9"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              x1="15"
              y1="9"
              x2="15.01"
              y2="9"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
          <p className="text-base font-normal text-red-500 mb-6 max-w-sm">
            {errorMessage || "The payment did not go through. Please try again."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {onUseDifferentCard ? (
              <button
                type="button"
                onClick={onUseDifferentCard}
                className="px-4 py-2 bg-redColor rounded-md text-whiteColor text-sm font-medium cursor-pointer"
              >
                Use a different card
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-redColor rounded-md text-whiteColor text-sm font-medium cursor-pointer"
              >
                Try Again
              </button>
            )}
            <button
              type="button"
              onClick={() => handleHardNavigate("/mu/home")}
              className="px-4 py-2 border border-borderColor rounded-md text-headerColor text-sm font-medium hover:bg-gray-50 cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
