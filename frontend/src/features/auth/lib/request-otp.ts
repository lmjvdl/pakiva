import { postJson, notify } from "@/lib/api/client";
import { otpRequestResponseSchema } from "@/features/auth/schemas";

/** Ask the backend to send a login code; toasts the backend message and returns the fake code in test mode. */
export async function requestOtp(mobile: string): Promise<{ ok: boolean; fakeCode: string | null }> {
  const result = await postJson("/accounts/otp/request/", { mobile }, otpRequestResponseSchema);
  notify(result);
  return { ok: result.ok, fakeCode: result.ok ? (result.data?.fake_code ?? null) : null };
}
