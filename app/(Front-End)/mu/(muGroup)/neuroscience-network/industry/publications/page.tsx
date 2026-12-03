import PublicationSectionPart from "../../../psychology-network/industry/publications/_components/PublicationSectionPart";
import { IndustryHeader } from "../_components";

export default function PublicationsPage() {
  return (
    <div className="flex w-full min-w-0 flex-col">
      <div className="flex w-full min-w-0 flex-1 flex-col">
        {/* Desktop Header - Hidden on mobile */}
        <div className="hidden md:block">
          <IndustryHeader
            title="Publications"
            description="Explore new publications from the brain health community."
          />
        </div>

        {/* Main Content */}
        <div className="flex w-full min-w-0 flex-col items-start gap-6 py-2 md:py-4">
          <div className="flex w-full min-w-0 flex-col items-start gap-6">
            <PublicationSectionPart />
          </div>
        </div>
      </div>
    </div>
  );
}
