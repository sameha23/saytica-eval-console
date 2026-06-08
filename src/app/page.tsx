import Link from "next/link";

function Card({
  href,
  title,
  body,
}: {
  href: string;
  title: string;
  body: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
    >
      <h2 className="text-lg font-semibold text-ink group-hover:text-accent">
        {title}
      </h2>
      <p className="mt-2 text-sm text-slate-600">{body}</p>
    </Link>
  );
}

export default function Home() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-ink">Eval Console</h1>
      <p className="mt-1 text-slate-600">
        Two views over our model evaluations and annotation work.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card
          href="/leaderboard"
          title="Model Leaderboard →"
          body="Compare models on accuracy, latency and cost. Sort by any metric, search by name or provider."
        />
        <Card
          href="/board"
          title="Task Board →"
          body="Annotators move their tasks forward; clients see a read-only summary of progress per project."
        />
      </div>
    </div>
  );
}
