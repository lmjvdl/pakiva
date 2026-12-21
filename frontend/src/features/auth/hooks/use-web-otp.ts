"use client";

import { useEffect } from "react";

interface OtpCredential extends Credential {
  code: string;
}

type OtpRequestOptions = CredentialRequestOptions & { otp: { transport: string[] } };

const isOtpCredential = (credential: Credential | null): credential is OtpCredential =>
  credential !== null && typeof (credential as Partial<OtpCredential>).code === "string";

/**
 * Android (Chrome) fills the code from the incoming SMS when its last line reads `@<site host> #<code>`.
 * iOS and keyboards use the `autocomplete="one-time-code"` attribute of the first input instead.
 */
export function useWebOtp(onCode: (code: string) => void): void {
  useEffect(() => {
    if (typeof window === "undefined" || !("OTPCredential" in window) || !navigator.credentials) return;
    const controller = new AbortController();
    const options: OtpRequestOptions = { otp: { transport: ["sms"] }, signal: controller.signal };
    navigator.credentials
      .get(options)
      .then((credential) => {
        if (isOtpCredential(credential)) onCode(credential.code);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [onCode]);
}
