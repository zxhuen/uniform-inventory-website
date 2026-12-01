"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const errorMessages: Record<string, string> = {
  cancelled: "Google sign-in was cancelled.",
  oauth: "Google sign-in could not be completed. Please try again.",
  session: "Your sign-in session has expired. Please sign in again.",
  unauthorized:
    "This Google account is not authorized to access the inventory system.",
  backend_unavailable:
    "The inventory sign-in service is unavailable. Please try again shortly.",
  backend_error:
    "We could not verify your access. Please try again or contact your administrator.",
  configuration:
    "Sign-in is not configured correctly. Please contact your administrator.",
};

export default function GoogleLoginButton({ error }: { error?: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(
    error ? errorMessages[error] ?? errorMessages.oauth : "",
  );

  async function handleGoogleSignIn() {
    if (isLoading) return;

    setIsLoading(true);
    setMessage("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signInError) {
        setMessage("Google sign-in could not be started. Please try again.");
        setIsLoading(false);
      }
    } catch {
      setMessage("Google sign-in could not be started. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={isLoading}
        className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-[#D2D2D7] bg-white px-4 text-sm font-medium text-[#1D1D1F] transition-colors duration-150 hover:bg-[#F5F5F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F] disabled:cursor-wait disabled:opacity-70"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="size-[18px]"
        >
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.65 5.93c4.47-4.13 7.12-10.2 7.12-17.58Z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.47 0 11.9-2.13 15.86-5.87l-7.65-5.93c-2.13 1.43-4.85 2.3-8.21 2.3-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
          />
        </svg>
        {isLoading ? "Redirecting to Google..." : "Continue with Google"}
      </button>

      {message && (
        <p
          role="alert"
          aria-live="polite"
          className="mt-4 text-center text-xs leading-5 text-[#6E6E73]"
        >
          {message}
        </p>
      )}
    </>
  );
}
