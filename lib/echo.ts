import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { getToken, setToken } from "@/lib/token";

// Essential for Echo to find Pusher in a browser environment
if (typeof window !== "undefined") {
  (window as any).Pusher = Pusher;
}

const baseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://vini.softvenceomegaforce.cloud/api";

const configuredDriver = (
  process.env.NEXT_PUBLIC_BROADCAST_DRIVER || ""
).toLowerCase();

const reverbKey = process.env.NEXT_PUBLIC_REVERB_APP_KEY;
const pusherKey = process.env.NEXT_PUBLIC_PUSHER_APP_KEY;
const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_APP_CLUSTER || "mt1";

const useReverb =
  configuredDriver === "reverb" ||
  (configuredDriver !== "pusher" && Boolean(reverbKey));

const activeKey = useReverb ? reverbKey : pusherKey;

function resolveReverbHost(): string {
  if (process.env.NEXT_PUBLIC_REVERB_HOST) {
    return process.env.NEXT_PUBLIC_REVERB_HOST;
  }
  try {
    return new URL(baseUrl).hostname;
  } catch {
    return "localhost";
  }
}

function resolveReverbScheme(): "http" | "https" {
  if (process.env.NEXT_PUBLIC_REVERB_SCHEME) {
    return process.env.NEXT_PUBLIC_REVERB_SCHEME === "http" ? "http" : "https";
  }
  try {
    return new URL(baseUrl).protocol === "http:" ? "http" : "https";
  } catch {
    return "https";
  }
}

async function authorizeBroadcastChannel(
  channelName: string,
  socketId: string,
): Promise<any> {
  const sendAuth = async (token: string | null) =>
    fetch(`${baseUrl}/broadcasting/auth`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token || ""}`,
      },
      body: JSON.stringify({
        socket_id: socketId,
        channel_name: channelName,
      }),
    });

  let token = await getToken();
  let res = await sendAuth(token);

  // Attempt one silent token refresh on 401 so realtime survives JWT rotation
  if (res.status === 401) {
    try {
      const refreshRes = await fetch(`${baseUrl}/refresh`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        const refreshedToken = refreshData?.token || refreshData?.data?.token;
        if (typeof refreshedToken === "string" && refreshedToken.length > 0) {
          await setToken(refreshedToken);
          res = await sendAuth(refreshedToken);
        }
      }
    } catch {
      // Fallback to error below
    }
  }

  if (!res.ok) {
    throw new Error(`Broadcast authorization failed with status ${res.status}`);
  }

  return res.json();
}

const authorizer = (channel: { name: string }) => ({
  authorize: (
    socketId: string,
    callback: (error: Error | null, authData: any) => void,
  ) => {
    authorizeBroadcastChannel(channel.name, socketId)
      .then((data) => callback(null, data))
      .catch((err) => callback(err, null));
  },
});

const reverbScheme = resolveReverbScheme();
const reverbPort = Number(
  process.env.NEXT_PUBLIC_REVERB_PORT ||
    (reverbScheme === "https" ? 443 : 8080),
);

const echo: Echo<"reverb"> | Echo<"pusher"> | null =
  typeof window !== "undefined" && activeKey
    ? useReverb
      ? new Echo({
          broadcaster: "reverb",
          key: activeKey,
          wsHost: resolveReverbHost(),
          wsPort: reverbPort,
          wssPort: reverbPort,
          forceTLS: reverbScheme === "https",
          enabledTransports: ["ws", "wss"],
          authorizer,
        })
      : new Echo({
          broadcaster: "pusher",
          key: activeKey,
          cluster: pusherCluster,
          forceTLS: true,
          authorizer,
        })
    : null;

export function disconnectEcho(): void {
  try {
    echo?.disconnect();
  } catch {
    // Ignore disconnect errors on teardown
  }
}

export default echo;
