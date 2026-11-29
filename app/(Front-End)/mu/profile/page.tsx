import ProfileEducationList from "../../_components/mainPage/profile/Education/ProfileEducationList";
import ProfileExpreance from "../../_components/mainPage/profile/expreance/ProfileExpreance";
import ProfileAbout from "../../_components/mainPage/profile/ProfileAbout";
import ProfileFocusAreasCard from "../../_components/mainPage/profile/ProfileFocusAreasCard";
import ProfileHeroSection from "../../_components/mainPage/profile/ProfileHeroSection";
import ProfilePostList from "../../_components/mainPage/profile/ProfilePostList";
import ProfileSetupChecklist from "../../_components/mainPage/profile/ProfileSetupChecklist";
import ProfileSkillsCard from "../../_components/mainPage/profile/ProfileSkillsCard";

function ProfilePages() {
  return (
    <div className="space-y-6">
      <ProfileHeroSection />
      <ProfileSetupChecklist />

      <div>
        <ProfileAbout />
        <ProfilePostList />
        <ProfileExpreance />
        <ProfileEducationList />
        <ProfileSkillsCard />
        <ProfileFocusAreasCard />
      </div>
    </div>
  );
}

export default ProfilePages;
