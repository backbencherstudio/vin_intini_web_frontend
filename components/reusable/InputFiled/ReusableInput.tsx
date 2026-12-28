import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type ReusableInputProps = {
  id: string;
  label?: string;
  error?: string;
  containerClassName?: string;
  required?: boolean;
  /** Fixed text shown inside the field before the value, e.g. "$". */
  prefix?: string;
} & React.InputHTMLAttributes<HTMLInputElement>;

const ReusableInput = ({
  label,
  id,
  error,
  containerClassName,
  required,
  prefix,
  className,
  type = "text", // default type
  ...props
}: ReusableInputProps) => {
  return (
    <div className={cn("space-y-1.5", containerClassName)}>
      {label && (
        <Label
          htmlFor={id}
          className="text-sm text-descriptionColor font-medium"
        >
          {label} {required && <span className="text-redColor">*</span>}
        </Label>
      )}

      <div className="relative">
        {prefix && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-descriptionColor"
          >
            {prefix}
          </span>
        )}
        <input
          id={id}
          type={type}
          className={cn(
            "h-12! md:h-13! w-full px-3 border rounded-lg placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primaryColor/20 transition-all",
            error ? "border-red-500! focus:ring-red-500/20!" : "border-borderColor",
            className,
            prefix && "pl-7!",
            error && "border-red-500!",
          )}
          {...props}
        />
      </div>

      {error && <p className="text-red-500 text-xs">{error}</p>}
    </div>
  );
};

export default ReusableInput;
