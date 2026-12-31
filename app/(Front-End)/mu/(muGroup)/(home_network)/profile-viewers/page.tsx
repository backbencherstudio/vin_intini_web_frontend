import GroupSidbarWrapper from "@/app/(Front-End)/_components/mainPage/GroupSidbarWrapper";
import ProfileViewersList from "@/app/(Front-End)/_components/mainPage/profileViewers/ProfileViewersList";

function Page() {
  return (
    <div className="md:grid grid-cols-12 gap-6">
      <div className="md:col-span-8 col-span-12 space-y-4">
        <div className="border-b border-borderColor pb-4">
          <h1 className="text-xl font-semibold text-headerColor">
            Who viewed your profile
          </h1>
          <p className="mt-1 text-sm text-descriptionColor">
            Members who opened your profile recently. Only you can see this
            page.
          </p>
        </div>
        <ProfileViewersList />
      </div>
      <div className="col-span-4 hidden md:block border-l border-borderColor pl-4 md:pl-6">
        <div className="md:sticky md:top-25 md:max-h-[calc(100vh-7rem)] md:overflow-y-auto scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <GroupSidbarWrapper />
        </div>
      </div>
    </div>
  );
}

export default Page;
