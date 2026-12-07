export default function Loading() {
  return (
    <div aria-hidden="true">
      {/* Hero */}
      <section className="border-border border-b">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-8 px-4 py-20 sm:px-6 sm:py-28">
          <div className="bg-surface-muted h-11 w-3/4 animate-pulse rounded-xl sm:h-14" />
          <div className="bg-surface-muted -mt-3 h-6 w-1/2 animate-pulse rounded-lg" />
          <div className="bg-surface border-border h-14 w-full max-w-2xl animate-pulse rounded-full border shadow-md sm:h-16" />
        </div>
      </section>

      {/* What is */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:gap-12">
          <div className="flex-1">
            <div className="bg-surface-muted h-8 w-56 animate-pulse rounded-lg" />
            <div className="bg-surface-muted mt-4 h-4 w-full animate-pulse rounded" />
            <div className="bg-surface-muted mt-3 h-4 w-full animate-pulse rounded" />
            <div className="bg-surface-muted mt-3 h-4 w-2/3 animate-pulse rounded" />
            <div className="mt-5 flex gap-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="bg-surface-muted h-8 w-24 animate-pulse rounded-full"
                />
              ))}
            </div>
          </div>
          <div className="bg-surface-muted mx-auto aspect-[11/6] w-full max-w-md animate-pulse rounded-2xl md:w-5/12" />
        </div>
      </section>

      {/* Featured trainers */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="bg-surface-muted h-8 w-64 animate-pulse rounded-lg" />
        <div className="bg-surface-muted mt-2 h-4 w-80 max-w-full animate-pulse rounded" />
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <li key={index} className={index > 1 ? "hidden sm:block" : ""}>
              <div className="bg-surface-muted aspect-square w-full animate-pulse rounded-xl" />
              <div className="bg-surface-muted mt-3 h-4 w-3/4 animate-pulse rounded" />
              <div className="bg-surface-muted mt-2 h-3 w-1/2 animate-pulse rounded" />
            </li>
          ))}
        </ul>
      </section>

      {/* Popular cities */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="bg-surface-muted h-8 w-48 animate-pulse rounded-lg" />
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <li key={index}>
              <div className="rounded-card border-border bg-surface h-16 animate-pulse border" />
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="bg-surface-muted h-8 w-56 animate-pulse rounded-lg" />
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <li key={index}>
              <div className="rounded-card border-border bg-surface h-40 animate-pulse border" />
            </li>
          ))}
        </ol>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="rounded-card bg-surface-muted h-56 animate-pulse" />
      </section>
    </div>
  );
}
