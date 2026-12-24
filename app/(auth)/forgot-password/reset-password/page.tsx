"use client";
import ButtonReuseable from "@/components/reusable/CustomButton";
import ReusableInput from "@/components/reusable/InputFiled/ReusableInput";
import { useResetPasswordMutation } from "@/feature/slice/auth/authSlice";
import { OpenEyeIcon } from "@/public/svgIcons/Icons";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { FiEyeOff } from "react-icons/fi";
import {
  passwordRuleValidation,
  PasswordRulesList,
} from "../../_components/PasswordRules";

export default function Page() {
  const router = useRouter();
  const {
    register,
    formState: { errors },
    watch,
    handleSubmit,
  } = useForm();
  const [email, setEmail] = useState("");
  // Set when the page is opened from a reset link support emailed.
  const [linkToken, setLinkToken] = useState("");
  const [isShowingPassword, setIsShowingPassword] = useState(false);
  const [isShowingConfirmPassword, setIsShowingConfirmPassword] =
    useState(false);
  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const [showPasswordRules, setShowPasswordRules] = useState(false);
  const togglePasswordVisibility = () => {
    setIsShowingPassword((prev) => !prev);
  };


  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryEmail = params.get("email");
    const queryToken = params.get("token");
    if (queryEmail && queryToken) {
      setEmail(queryEmail);
      setLinkToken(queryToken);
      // Keep the one-time token out of browser history and referrers.
      window.history.replaceState(null, "", window.location.pathname);
      return;
    }
    const storedEmail = localStorage.getItem("resetEmail");
    if (storedEmail) {
      setEmail(storedEmail);
    }
  }, []);
  const onSubmit = async (data: any) => {
    try {
      const resetToken = linkToken || localStorage.getItem("resetToken") || "";

      const response = await resetPassword({
        email,
        new_password: data.new_password,
        new_password_confirmation: data.confirm_new_password,
        reset_token: resetToken || undefined,
      }).unwrap();

      toast.success(response?.message || "Password reset successfully.");
      const origin = localStorage.getItem("passwordResetOrigin");
      localStorage.removeItem("resetEmail");
      localStorage.removeItem("resetToken");
      localStorage.removeItem("resetOtp");
      localStorage.removeItem("passwordResetOrigin");
      if (origin === "admin") {
        router.push("/admin/login");
      } else {
        router.push("/login");
      }
    } catch (error: any) {
      toast.error(
        error?.data?.message || "An error occurred. Please try again.",
      );
    }
  };

  return (
    <div className="">
      <div className="">
        <div className="flex flex-col items-center text-center">
          <h1 className="mt-4 text-lg md:text-xl lg:text-2xl font-semibold text-headerColor">
            Reset password
          </h1>
          <p className="mt-2 text-sm text-descriptionColor max-w-75">
            {linkToken && email ? (
              <>
                Choose a new password for{" "}
                <span className="font-medium text-headerColor">{email}</span>
              </>
            ) : (
              "Change your password"
            )}
          </p>
        </div>

        <form className="mt-7 space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label
              htmlFor="new-password"
              className="block text-sm font-medium text-headerColor mb-2"
            >
              New Password
            </label>
            <div className="relative">
              <ReusableInput
                id="new-password"
                {...register("new_password", passwordRuleValidation)}
                onFocus={() => setShowPasswordRules(true)}
                type={isShowingPassword ? "text" : "password"}
                placeholder="••••••••"
                className=" rounded-lg "
              />
              <button
                type="button"
                onClick={togglePasswordVisibility}
                aria-label={
                  isShowingPassword ? "Hide password" : "Show password"
                }
                className="absolute right-3 top-1/2 active:scale-95 cursor-pointer  -translate-y-1/2 text-[#4A4C56]"
              >
                {isShowingPassword ? <FiEyeOff size={18} /> : <OpenEyeIcon />}
              </button>
            </div>
            {showPasswordRules && (
              <PasswordRulesList password={watch("new_password") || ""} />
            )}
          </div>
          {errors.new_password && (
            <p className="text-sm text-red-500">
              {errors.new_password.message as string}
            </p>
          )}

          <div>
            <label
              htmlFor="confirm-password"
              className="block text-sm font-medium text-headerColor mb-2"
            >
              Confirm New Password
            </label>
            <div className="relative">
              <ReusableInput
                id="confirm-password"
                {...register("confirm_new_password", {
                  required: "Please confirm your new password",
                  validate: (value) =>
                    value === watch("new_password") || "Passwords do not match",
                })}
                type={isShowingConfirmPassword ? "text" : "password"}
                placeholder="••••••••"
                className=" rounded-lg "
              />
              <button
                type="button"
                onClick={() => setIsShowingConfirmPassword((prev) => !prev)}
                aria-label={
                  isShowingConfirmPassword ? "Hide password" : "Show password"
                }
                className="absolute right-3 top-1/2 active:scale-95 cursor-pointer -translate-y-1/2 text-[#4A4C56]"
              >
                {isShowingConfirmPassword ? (
                  <FiEyeOff size={18} />
                ) : (
                  <OpenEyeIcon />
                )}
              </button>
            </div>
          </div>
          {errors.confirm_new_password && (
            <p className="text-sm text-red-500">
              {errors.confirm_new_password.message as string}
            </p>
          )}
          <ButtonReuseable
            type="submit"
            loading={isLoading}
            title="Reset Password"
            sendingMsg="Confirming..."
            className="w-full"
          />
        </form>
      </div>
    </div>
  );
}
