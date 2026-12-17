"use client";

import Image from "next/image";

import {
  useGetAboutUsQuery,
  type PublicTeamMember,
} from "@/feature/slice/aboutUs/aboutUs";

import { ExpandableText, SectionHeader, getInitials } from "./communityShared";
import LoopCarousel from "./LoopCarousel";

/**
 * Meet the Team, managed in Admin → Settings → Content Pages → About Us.
 * The API sends only active members, and none when the section is turned off; then
 * the whole section is left out.
 */
export default function MeetTheTeam({ className = "" }: { className?: string }) {
  const { data } = useGetAboutUsQuery({});
  const team: PublicTeamMember[] = (data?.data?.team ?? []).filter(
    (member: PublicTeamMember) => member?.name?.trim(),
  );

  if (team.length === 0) return null;

  return (
    <section aria-labelledby="meet-the-team-heading" className={`w-full bg-white py-12 sm:py-16 lg:py-24 ${className}`}>
      <div className="container">
        <SectionHeader
            headingId="meet-the-team-heading"
            eyebrow="Meet Our Team"
            title="Meet The"
            highlight="Mind Unite Team"
            description="The people building a home for brain health professionals, students, and industry partners."
          />

        <div className="mt-10 sm:mt-12">
          <LoopCarousel
            items={team}
            itemLabel="team member"
            getKey={(member, index) => `${member.name}-${index}`}
            renderItem={(member) => <TeamCard member={member} />}
            delay={3500}
            breakpoints={{
              540: { slidesPerView: 2, spaceBetween: 20 },
              1024: { slidesPerView: 3, spaceBetween: 24 },
              1280: { slidesPerView: 4, spaceBetween: 24 },
            }}
          />
        </div>
      </div>
    </section>
  );
}

function TeamCard({ member }: { member: PublicTeamMember }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E9EDF2] bg-white shadow-xs transition duration-300 hover:shadow-lg">
      <div className="relative aspect-[5/4] w-full overflow-hidden bg-gradient-to-br from-primaryColor/15 to-primaryColor/5">
        {member.photo_url ? (
          <Image
            src={member.photo_url}
            alt={member.name}
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 540px) 50vw, 100vw"
            className="object-cover object-top transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center text-5xl font-semibold text-primaryColor/70"
          >
            {getInitials(member.name)}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-5">
        <h3 className="text-lg font-semibold leading-[130%] text-[#1D1F2C] break-words">
          {member.name}
        </h3>
        {member.title && (
          <p className="text-sm font-medium leading-[150%] text-primaryColor break-words">
            {member.title}
          </p>
        )}
        {member.bio?.trim() && (
          <div className="mt-1.5">
            <ExpandableText
              text={member.bio.trim()}
              clampClassName="line-clamp-3"
              className="text-sm leading-[160%] text-[#777980]"
            />
          </div>
        )}
      </div>
    </article>
  );
}
