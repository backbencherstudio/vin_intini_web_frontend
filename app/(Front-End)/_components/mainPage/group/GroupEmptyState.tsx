import { LucideIcon } from "lucide-react";
import React from "react";

/** Empty list card for the Groups tabs: icon, title, a short hint and an optional action. */
function GroupEmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mt-4 flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-borderColor bg-white px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primaryColor/10">
        <Icon className="h-6 w-6 text-primaryColor" aria-hidden />
      </div>
      <h3 className="text-base font-semibold text-headerColor sm:text-lg">
        {title}
      </h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-descriptionColor">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export default GroupEmptyState;
