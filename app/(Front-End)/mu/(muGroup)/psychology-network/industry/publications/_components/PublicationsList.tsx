import { PublicationDataType } from "@/lib/type";
import { PublicationCard } from "./PublicationCard";

export const PublicationsList = ({
  publications,
  emptyMessage = "No publications found in this category",
}: {
  publications: PublicationDataType[];
  emptyMessage?: string;
}) => {
  return (
    <div className="flex w-full flex-col items-stretch min-w-0">
      {publications.length > 0 ? (
        <div className="flex w-full min-w-0 flex-col gap-3.5 sm:gap-4">
          {publications.map((publication) => (
            <PublicationCard key={publication.id} publication={publication} />
          ))}
        </div>
      ) : (
        <div className="flex w-full flex-col items-center justify-center rounded-xl border border-borderColor/70 bg-sectionColor/60 p-8 sm:p-12 text-center">
          <p className="text-liteDescriptionColor text-sm sm:text-base">
            {emptyMessage}
          </p>
        </div>
      )}
    </div>
  );
};
