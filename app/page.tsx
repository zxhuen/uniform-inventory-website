"use client";

import { useState } from "react";

export default function Home() {
  const [notice, setNotice] = useState<string | null>(null);

  function handleGoogleSignIn() {
    setNotice(
      "Google sign-in is not connected yet. Please contact your administrator.",
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="px-6 py-6 sm:px-10">
        <p className="text-sm font-medium tracking-[-0.01em] text-[#1D1D1F]">
          Uniform Inventory
        </p>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <section
          aria-labelledby="login-heading"
          className="w-full max-w-[360px]"
        >
          <div className="mb-8 text-center">
            <h1
              id="login-heading"
              className="text-[28px] font-medium leading-tight tracking-[-0.035em] text-[#1D1D1F]"
            >
              Welcome back.
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#86868B]">
              Sign in to continue to your inventory dashboard.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-[#D2D2D7] bg-white px-4 text-sm font-medium text-[#1D1D1F] transition-colors duration-150 hover:bg-[#F5F5F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F]"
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
            Continue with Google
          </button>

          {notice && (
            <p
              role="status"
              aria-live="polite"
              className="mt-4 text-center text-xs leading-5 text-[#6E6E73]"
            >
              {notice}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
