export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6">
        <h1 className="text-4xl font-semibold tracking-tight">Supabase Demo: My Notes</h1>
        <p className="mt-3 text-zinc-600">
          Minimal Next.js app showing email/password auth + Postgres private notes with realtime updates.
        </p>
        <div className="mt-8 flex gap-3">
          <a className="rounded-md bg-zinc-900 px-4 py-2 text-white" href="/login">
            Go to Login
          </a>
          <a className="rounded-md border px-4 py-2" href="/notes">
            Go to Notes
          </a>
        </div>
      </main>
    </div>
  );
}
