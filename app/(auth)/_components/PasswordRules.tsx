import { Check } from "lucide-react";

/**
 * The server's password rules (register and password reset both ask
 * `Password::min(8)->letters()->numbers()`), shared by the sign-up and
 * reset-password forms so both show and check the same thing.
 */
export function getPasswordChecks(password: string) {
  return [
    {
      id: "length",
      label: "At least 8 characters",
      met: password.length >= 8,
    },
    {
      id: "letter",
      label: "At least one letter (A-Z or a-z)",
      met: /[a-zA-Z]/.test(password),
    },
    {
      id: "number",
      label: "At least one number (0-9)",
      met: /\d/.test(password),
    },
  ];
}

/** react-hook-form rules giving the same messages as the checks above. */
export const passwordRuleValidation = {
  required: "Password is required",
  minLength: {
    value: 8,
    message: "Password must be at least 8 characters",
  },
  validate: {
    hasLetter: (val: string) =>
      /[a-zA-Z]/.test(val) || "Password must contain at least one letter",
    hasNumber: (val: string) =>
      /\d/.test(val) || "Password must contain at least one number",
  },
};

export function PasswordRulesList({ password }: { password: string }) {
  return (
    <ul
      aria-label="Password requirements"
      className="mt-2.5 space-y-1.5 rounded-lg border border-borderColor/70 bg-[#F9FAFB] px-3 py-2.5"
    >
      {getPasswordChecks(password).map((rule) => (
        <li
          key={rule.id}
          className={`flex items-center gap-2 text-xs transition-colors ${
            rule.met ? "font-medium text-emerald-700" : "text-descriptionColor/80"
          }`}
        >
          <span
            aria-hidden="true"
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
              rule.met
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-gray-300 bg-white text-transparent"
            }`}
          >
            <Check className="h-2.5 w-2.5 stroke-[3]" />
          </span>
          <span>{rule.label}</span>
        </li>
      ))}
    </ul>
  );
}
