export default function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <p className="text-sm font-medium text-slate-500">
          This section is not yet implemented.
        </p>
        <p className="mt-1 text-xs text-slate-400">
          It will be built in a later milestone.
        </p>
      </div>
    </div>
  );
}
