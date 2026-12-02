import IndustryMessageRoot from "../../../(pro-industry)/industry-message/_component/IndustryMessageRoot";

export default function CompanyMessagePage() {
  return (
    <div className="h-full md:pl-4 bg-white">
      <div className="border rounded-2xl w-full overflow-hidden bg-white">
        <IndustryMessageRoot defaultMode="user" />
      </div>
    </div>
  );
}
