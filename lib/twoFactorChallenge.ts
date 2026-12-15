// The sign-in challenge issued by /login (or a social sign-in) once the password
// step passed. Every 2FA step, including email recovery, must send it back.
const STORAGE_KEY = "mu_2fa_challenge";

export function readTwoFactorChallenge(email: string): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as {
      email?: string;
      challenge_token?: string;
    };
    if (
      parsed?.challenge_token &&
      (!email || parsed?.email?.toLowerCase() === email.toLowerCase())
    ) {
      return parsed.challenge_token;
    }
  } catch {
    // ignore corrupted sessionStorage
  }
  return "";
}

export function clearTwoFactorChallenge(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(STORAGE_KEY);
}
