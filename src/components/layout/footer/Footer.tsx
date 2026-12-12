export default function Footer() {
  return (
    <footer className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 bg-white px-5 py-4 text-[11px] text-slate-400 sm:flex-row sm:px-6">
      <p>
        &copy; {new Date().getFullYear()} ASHBHUB IRP.
        All rights reserved.
      </p>

      <div className="flex items-center gap-3">
        <span>Development preview</span>
        <span className="h-1 w-1 rounded-full bg-slate-300" />
        <span>Version 0.1.0</span>
      </div>
    </footer>
  );
}
