import Loading from "@/components/reusable/Loader";

function loading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white">
      <Loading />
    </div>
  );
}

export default loading;
