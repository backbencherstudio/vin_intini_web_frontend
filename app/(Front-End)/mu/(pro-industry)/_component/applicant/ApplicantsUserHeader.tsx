"use client";

import { useStartIndustryConversationWithUserMutation } from "@/feature/slice/message/industryMessageSlice";
import { JobApplicationDetailsType } from "@/lib/type";
import { LocationIcon, PhoneIcon } from "@/public/svgIcons/Icons";
import { Loader2, Mail, MessageSquare } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import ApplicantStatusUpdate from "./ApplicantStatusUpdate";
import VerifiedBadge from "@/components/reusable/VerifiedBadge";
import { formatApplicationId } from "@/lib/jobStatusHelper";

function ApplicantsUserHeader({
  applicant,
}: {
  applicant: JobApplicationDetailsType;
}) {
  const router = useRouter();
  const [startConversation, { isLoading: isStarting }] =
    useStartIndustryConversationWithUserMutation();

  const handleMessageApplicant = async () => {
    const targetUserId =
      applicant.applicant?.id || (applicant as any).user_id;

    if (!targetUserId) {
      if (applicant.email) {
        window.location.href = `mailto:${applicant.email}`;
      } else {
        toast.error("Applicant details not available for messaging.");
      }
      return;
    }

    try {
      const res = await startConversation(targetUserId).unwrap();
      if (res?.data?.id) {
        router.push(`/mu/industry-message/${res.data.id}`);
      }
    } catch (err: any) {
      console.error("Failed to start conversation with applicant", err);
      toast.error(err?.data?.message || "Failed to start conversation.");
    }
  };
  // Derive display data
  const candidateName =
    applicant.full_name || applicant.applicant?.name || "Candidate";
  const profileUser = applicant.applicant?.username || applicant.applicant?.id;
  const profileHref = profileUser ? `/mu/profile/${profileUser}` : null;
  const userInitials =
    candidateName
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "AP";

  return (
    <section className="rounded-xl border border-grayColor2 bg-white p-4 md:p-6 mb-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {/* Avatar */}
            <div className="w-12 h-12 md:w-14 md:h-14 rounded-full overflow-hidden bg-primaryColor text-white flex items-center justify-center font-bold text-base md:text-lg shrink-0 border border-gray-100 shadow-2xs">
              {applicant.applicant?.profile_image ? (
                <Image
                  src={applicant.applicant.profile_image}
                  alt={candidateName}
                  width={70}
                  height={70}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{userInitials}</span>
              )}
            </div>

            {/* Name and Subtitle */}
            <div>
              <h1 className="flex items-center gap-1.5 text-base md:text-lg lg:text-xl font-bold text-headerColor">
                {profileHref ? (
                  <Link
                    href={profileHref}
                    className="hover:text-primaryColor hover:underline transition-colors"
                    title={`View ${candidateName}'s profile`}
                  >
                    {candidateName}
                  </Link>
                ) : (
                  candidateName
                )}
                <VerifiedBadge show={applicant.applicant?.has_verified_badge} />
              </h1>
              <p className="text-xs md:text-sm text-descriptionColor mt-0.5">
                {applicant?.current_position || "No position available"}
              </p>
            </div>
          </div>

          {/* Right: Status */}
          <div className="flex items-center gap-2">
            <span className="text-xs md:text-sm text-descriptionColor font-medium">
              Status
            </span>
            <ApplicantStatusUpdate
              row={{
                id: applicant.id,
                application_id: applicant.id,
                status: applicant.status,
              }}
              className="inline-flex"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
          {/* Left contact info pills */}
          <div className="flex flex-wrap items-center gap-2">
            {applicant.email && (
              <Link
                href={`mailto:${applicant.email}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-grayColor2/60 bg-bgLightColor text-xs md:text-sm text-descriptionColor hover:border-primaryColor hover:text-primaryColor transition-colors"
              >
                <Mail className="w-3.5 h-3.5 opacity-70" />
                <span>{applicant.email}</span>
              </Link>
            )}
            {applicant.phone_number && (
              <Link
                href={`tel:${applicant.phone_number}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-grayColor2/60 text-xs md:text-sm text-descriptionColor hover:border-primaryColor hover:text-primaryColor bg-bgLightColor transition-colors"
              >
                <PhoneIcon className="w-3.5 h-3.5 opacity-70" />
                <span>{applicant.phone_number}</span>
              </Link>
            )}
            {applicant.location && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-grayColor2/60 text-xs md:text-sm text-descriptionColor bg-bgLightColor">
                <LocationIcon className="w-3.5 h-3.5 opacity-70" />
                <span>{applicant.location}</span>
              </span>
            )}
          </div>

          {/* Right action buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs md:text-sm px-3 py-1.5 rounded-full border border-grayColor2/60 text-descriptionColor bg-bgLightColor">
              Application ID: {formatApplicationId(applicant.application_id || applicant.id) || (applicant.id ? `#${applicant.id}` : "N/A")}
            </span>
            <button
              type="button"
              onClick={handleMessageApplicant}
              disabled={isStarting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primaryColor hover:bg-primaryColor/90 text-white text-xs md:text-sm font-medium transition cursor-pointer shadow-xs disabled:opacity-70"
            >
              {isStarting ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <MessageSquare className="w-4 h-4 fill-white" />
              )}
              <span>{isStarting ? "Opening Chat…" : "Send Message"}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ApplicantsUserHeader;
