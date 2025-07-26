export default function Hero() {
  return (
    <div className="relative isolate overflow-hidden bg-background">
      <svg
        aria-hidden="true"
        className="absolute inset-0 -z-10 w-full h-full"
        width="100%"
        height="100%"
        viewBox="0 0 1920 1080"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ pointerEvents: "none" }}
      >
        <defs>
          <pattern
            id="grid"
            width="240"
            height="180"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 240 0 L 0 0 0 180"
              fill="none"
              stroke="white"
              strokeWidth="1"
              opacity="0.08"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      <div
        aria-hidden="true"
        className="absolute top-10 left-[calc(50%-4rem)] -z-10 transform-gpu blur-3xl sm:left-[calc(50%-18rem)] lg:top-[calc(50%-30rem)] lg:left-48 xl:left-[calc(50%-24rem)]"
      >
        <div
          style={{
            clipPath:
              "polygon(73.6% 51.7%, 91.7% 11.8%, 100% 46.4%, 97.4% 82.2%, 92.5% 84.9%, 75.7% 64%, 55.3% 47.5%, 46.5% 49.4%, 45% 62.9%, 50.3% 87.2%, 21.3% 64.1%, 0.1% 100%, 5.4% 51.1%, 21.4% 63.9%, 58.9% 0.2%, 73.6% 51.7%)",
          }}
          className="aspect-[1108/632] w-[69.25rem] bg-gradient-to-tr from-primary to-background opacity-20"
        />
      </div>
      <div className="mx-auto max-w-7xl px-6 pt-10 pb-24 sm:pb-32 lg:flex lg:px-8 lg:py-40">
        <div className="mx-auto max-w-2xl shrink-0 lg:mx-0 lg:pt-8">
          <h1 className="font-[var(--font-heading)] text-5xl tracking-tight text-white sm:text-7xl">
            Power Up Your Gym Operations
          </h1>
          <p className="mt-6 font-[var(--font-subheading)] text-lg/8 text-foreground/80">
            Complete multi-tenant gym management platform that scales with your
            fitness empire.
          </p>
          <div className="mt-10 flex items-center gap-x-6">
            <a
              href="#"
              className="rounded-md bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Start Free Trial
            </a>
            <a
              href="#"
              className="text-sm font-semibold leading-6 text-foreground"
            >
              Watch Demo <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
        <div className="mx-auto mt-16 flex max-w-2xl sm:mt-24 lg:mt-0 lg:mr-0 lg:ml-10 lg:max-w-none lg:flex-none xl:ml-32">
          <div className="max-w-3xl flex-none sm:max-w-5xl lg:max-w-none">
            <img
              alt="Repset gym management dashboard screenshot"
              src="https://images.unsplash.com/photo-1633251433222-11b34a66a334?q=80&w=2432&auto=format&fit=crop"
              width={2432}
              height={1442}
              className="w-[76rem] rounded-xl bg-white/5 shadow-2xl shadow-primary/20 ring-1 ring-white/10"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
