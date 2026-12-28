import JobListFilterSection from "../../_component/jobs/JobListFilterSection";
import JobListStats from "../../_component/jobs/JobListStats";

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <JobListFilterSection />
      <JobListStats />
      {children}
    </div>
  );
}

export default Layout;
