import {
  GlobalIcon,
  GroupUserIcon,
  MultiUserIcon,
} from "@/public/svgIcons/Icons";
import { Lock } from "lucide-react";

/** Who can see a post, by the API's `visibility`; unknown or empty reads as public. */
const VISIBILITY_LOOK: Record<
  string,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  public: { label: "Anyone", Icon: GlobalIcon },
  connections: { label: "Connections only", Icon: MultiUserIcon },
  followers: { label: "Followers", Icon: MultiUserIcon },
  groups: { label: "Group members", Icon: GroupUserIcon },
  group: { label: "Group members", Icon: GroupUserIcon },
  private: { label: "Only me", Icon: Lock },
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
