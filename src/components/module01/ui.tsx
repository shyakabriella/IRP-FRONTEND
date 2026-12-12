"use client";
import type { ReactNode } from "react";

export const card = "rounded-xl border border-slate-200 bg-white p-4 sm:p-5";
export const input = "min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-2 focus:outline-[#575bd5]";
export const button = "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";
export const primary = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#575bd5] px-3 py-2 text-sm font-medium text-white hover:bg-[#484cba] disabled:opacity-50";

export function Skeleton() {
  return <div role="status" aria-label="Loading records" className="space-y-3 py-4">
    {[1, 2, 3].map((row) => <div key={row} className="h-9 animate-pulse rounded-lg bg-slate-100" />)}
  </div>;
}

export function Feedback({ error, notice }: { error?: string; notice?: string }) {
  if (!error && !notice) return null;
  return <p role={error ? "alert" : "status"} className={`my-3 rounded-lg px-3 py-2 text-sm ${error ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>{error ?? notice}</p>;
}

export function Pagination({ meta, change }: { meta: { current_page: number; last_page: number; total: number }; change: (page: number) => void }) {
  return <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
    <span>{meta.total} records · Page {meta.current_page} of {meta.last_page}</span>
    <div className="flex gap-2">
      <button type="button" className={button} onClick={() => change(meta.current_page - 1)} disabled={meta.current_page <= 1}>Previous</button>
      <button type="button" className={button} onClick={() => change(meta.current_page + 1)} disabled={meta.current_page >= meta.last_page}>Next</button>
    </div>
  </div>;
}

export function Table({ columns, children }: { columns: string[]; children: ReactNode }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-left text-sm">
    <thead className="bg-slate-50 text-slate-600"><tr>{columns.map((column) => <th key={column} scope="col" className="px-3 py-2 font-medium">{column}</th>)}</tr></thead>
    <tbody className="divide-y divide-slate-100 [&_td]:px-3 [&_td]:py-3">{children}</tbody>
  </table></div>;
}

export function Options({ values }: { values: readonly string[] }) {
  return values.map((value) => <option key={value} value={value}>{value}</option>);
}
