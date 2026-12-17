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
 *
 * With highlightFeatured (the home page), the member the admin featured is shown on
 * their own above the carousel of everyone else. The About Us page keeps them all in
 * the carousel, since its Who We Are section already introduces the founder.
 */
export default function MeetTheTeam({
  className = "",
  highlightFeatured = false,
}: {
  className?: string;
  highlightFeatured?: boolean;
}) {
  const { data } = useGetAboutUsQuery({});
  const team: PublicTeamMember[] = (data?.data?.team ?? []).filter(
    (member: PublicTeamMember) => member?.name?.trim(),
  );

  if (team.length === 0) return null;

  const featured = highlightFeatured
    ? team.find((member) => member.is_featured)
    : undefined;
  const carouselMembers = featured
    ? team.filter((member) => member !== featured)
    : team;

  return (
    <section
      aria-labelledby="meet-the-team-heading"
      className={`w-full bg-white py-12 sm:py-16 lg:py-24 ${className}`}
    >
      <div className="container">
        <SectionHeader
          headingId="meet-the-team-heading"
          eyebrow="Meet Our Team"
          title="Meet The"
          highlight="Mind Unite Team"
          description="Building the platform for brain health professionals, students, and industry partners."
        />

        {featured && (
          <div className="mt-10 sm:mt-12">
            <FeaturedMemberCard member={featured} />
          </div>
        )}

        {carouselMembers.length > 0 && (
          <div className={featured ? "mt-8 sm:mt-10" : "mt-10 sm:mt-12"}>
            <LoopCarousel
              items={carouselMembers}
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
        )}
      </div>
    </section>
  );
}

/**
 * The featured member, as a soft brand-tinted spotlight as wide as the carousel below,
 * so it reads as the lead of the section rather than one more card.
 */
function FeaturedMemberCard({ member }: { member: PublicTeamMember }) {
  return (
    <article className="relative isolate overflow-hidden rounded-3xl border border-primaryColor/15 bg-gradient-to-br from-[#E3F6F8] via-[#F3FBFC] to-white p-6 shadow-sm sm:p-8 lg:p-12">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-primaryColor/15 blur-3xl"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-20 -z-10 h-72 w-72 rounded-full bg-[#07C3BB]/10 blur-3xl"
      />

      <div className="flex flex-col items-center gap-6 text-center md:flex-row md:items-center md:gap-10 md:text-left lg:gap-14">
        <div className="relative aspect-[4/5] w-44 shrink-0 overflow-hidden rounded-2xl bg-primaryColor/10 shadow-lg ring-4 ring-white sm:w-52 md:w-60 lg:w-72">
          {member.photo_url ? (
            <Image
              src={member.photo_url}
              alt={member.name}
              fill
              priority
              sizes="(min-width: 1024px) 288px, (min-width: 768px) 240px, 208px"
              className="object-cover object-top"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-full w-full items-center justify-center text-6xl font-semibold text-primaryColor/70"
            >
              {getInitials(member.name)}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          {member.title && (
            <p className="inline-flex max-w-full rounded-full border border-primaryColor/20 bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-primaryColor sm:text-sm">
              <span className="truncate">{member.title}</span>
            </p>
          )}
          <h3 className="mt-4 text-3xl font-semibold leading-[120%] text-[#1D1F2C] break-words sm:text-4xl lg:text-5xl">
            {member.name}
          </h3>
          <span
            aria-hidden="true"
            className="mx-auto mt-5 block h-1 w-14 rounded-full bg-primaryColor md:mx-0"
          />
          {member.bio?.trim() && (
            <div className="mt-5 max-w-2xl md:max-w-none">
              <ExpandableText
                text={member.bio.trim()}
                clampClassName="line-clamp-6"
                className="text-justify hyphens-auto text-base leading-[170%] text-[#4A4C56] [text-align-last:center] md:[text-align-last:left] lg:text-lg"
              />
            </div>
          )}
        </div>
      </div>
    </article>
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
