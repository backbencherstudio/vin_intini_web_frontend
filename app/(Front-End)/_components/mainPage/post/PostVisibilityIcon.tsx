// The Material icons the mobile app shows (Icons.public, people_alt, groups,
// lock), so a post looks the same on the web and in the app.
import { MdGroups, MdLock, MdPeopleAlt, MdPublic } from "react-icons/md";

/** Who can see a post, by the API's `visibility`; unknown or empty reads as public. */
const VISIBILITY_LOOK: Record<
  string,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  public: { label: "Anyone", Icon: MdPublic },
  connections: { label: "Connections only", Icon: MdPeopleAlt },
  followers: { label: "Followers", Icon: MdPeopleAlt },
  groups: { label: "Group members", Icon: MdGroups },
  group: { label: "Group members", Icon: MdGroups },
  private: { label: "Only me", Icon: MdLock },
};

/** The small icon after a post's time, as LinkedIn and Facebook show it. */
export default function PostVisibilityIcon({
  visibility,
  className = "h-3.5 w-3.5",
}: {
  visibility?: string | null;
  className?: string;
}) {
  const look =
    VISIBILITY_LOOK[(visibility || "").trim().toLowerCase()] ||
    VISIBILITY_LOOK.public;
  const { Icon } = look;
  return (
    <span
      className="inline-flex shrink-0 items-center"
      title={look.label}
      aria-label={look.label}
      role="img"
    >
      <Icon className={className} />
    </span>
  );
}
