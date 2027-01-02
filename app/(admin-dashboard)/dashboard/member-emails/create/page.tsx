import CreateOfferEmail from "@/app/(Front-End)/_components/adminDashboard/memberEmails/CreateOfferEmail";

type CreateOfferPageProps = {
  searchParams: Promise<{ from?: string }>;
};

export default async function Page({ searchParams }: CreateOfferPageProps) {
  const { from } = await searchParams;
  const fromId = Number(from);

  return (
    <CreateOfferEmail
      fromId={Number.isInteger(fromId) && fromId > 0 ? fromId : undefined}
    />
  );
}
