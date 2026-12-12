export default function SessionLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh items-center justify-center bg-[#f5f7fb] px-5"
    >
      <div className="flex flex-col items-center text-center">

        <div className="relative flex h-16 w-16 items-center justify-center">

          <div className="absolute inset-0 rounded-full border-4 border-indigo-100" />

          <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-[#575bd5]" />

          <span className="text-xs font-bold text-[#575bd5]">
            IRP
          </span>

        </div>

        <h2 className="mt-6 text-lg font-semibold text-slate-800">
          ASHBHUB IRP
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Verifying your session...
        </p>

        <p className="mt-1 text-xs text-slate-400">
          Preparing your secure workspace
        </p>

      </div>
    </div>
  );
}
