import GoogleLoginButton from "@/features/auth/components/google-login-button";

type LoginPageProps = {
  searchParams: Promise<{ error?: string | string[] }>;
};

export const instant = false;

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;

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

          <GoogleLoginButton
            error={Array.isArray(error) ? error[0] : error}
          />
        </section>
      </main>
    </div>
  );
}
