import AboutUs from "@/app/(Front-End)/_components/mainPage/aboutUs/AboutUs";
import ConnectingExpertise from "@/app/(Front-End)/_components/mainPage/aboutUs/ConnectingExpertise";
import ContactUs from "@/app/(Front-End)/_components/mainPage/aboutUs/ContactUs";
import FAQ from "@/app/(Front-End)/_components/mainPage/aboutUs/Faq";
import MeetTheTeam from "@/app/(Front-End)/_components/mainPage/aboutUs/MeetTheTeam";
import Testimonies from "@/app/(Front-End)/_components/mainPage/aboutUs/Testimonies";
import VideoTutorial from "@/app/(Front-End)/_components/mainPage/aboutUs/VedioTutorial";
import WhoAre from "../../../_components/mainPage/aboutUs/WhoAre";

export default function Page() {
  return (
    <div>
      <div>
        <AboutUs />
      </div>
      <div id="who-we-are" className="scroll-mt-24">
        <WhoAre />
      </div>
      <div>
        <ConnectingExpertise />
      </div>
      <MeetTheTeam />
      <div>
        <VideoTutorial />
      </div>
      {/* Sections alternate white and light blue; here Testimonials falls on white. */}
      <Testimonies className="bg-white" />
      <div>
        <FAQ />
      </div>
      <div>
        <ContactUs />
      </div>
    </div>
  );
}
