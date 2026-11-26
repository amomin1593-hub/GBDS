import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { portalReturnPath } from "@/lib/auth-return";

const OTP_TYPES: EmailOtpType[] = ["signup", "email", "recovery", "invite", "magiclink", "email_change"];

/**
 * Handles links from confirmation and password-reset emails.
 *  • ?token_hash=…&type=…  works on any device or browser (recommended email template)
 *  • ?code=…               default Supabase link; only works in the browser that started the sign-up
 *  • ?error=…              Supabase reports an expired or already-used link
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const nextParam = searchParams.get("next");
  const type = searchParams.get("type") as EmailOtpType | null;
  const isRecovery = type === "recovery" || nextParam === "/account/password";
  const next = isRecovery ? "/account/password" : portalReturnPath(nextParam ?? undefined);
  const fail = (reason: string) => NextResponse.redirect(`${origin}/admin?error=${reason}`);

  const errorCode = searchParams.get("error_code") ?? searchParams.get("error");
  if (errorCode) return fail(errorCode.includes("expired") ? "expired" : "link");

  const supabase = await createClient();

  const tokenHash = searchParams.get("token_hash");
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    return fail(/expired/i.test(error.message) ? "expired" : "link");
  }

  const code = searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    // Supabase has already confirmed the email at this point. The exchange fails when the link
    // is opened in a different browser or device from the one used to sign up.
    return fail(isRecovery ? "link" : "other-device");
  }

  return fail("link");
}
