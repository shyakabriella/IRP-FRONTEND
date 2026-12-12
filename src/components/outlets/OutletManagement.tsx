"use client";

import {
  useEffect,
  useState,
  useCallback,
  type FormEvent,
} from "react";

import Link from "next/link";

import {
  Store,
  Building2,
  Plus,
  Search,
  RefreshCw,
  Clock,
  Users,
  ChefHat,
  LayoutGrid,
  Archive,
  Pencil,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  useData,
  query,
  type Page as HotelPage,
  type RecordRow,
} from "@/components/module01/client";

import {
  outletRequest,
  outletPage,
} from "@/modules/outlets/services/outlet-api";

import type {
  Outlet,
  OutletOptions,
  Facility,
  ScheduleDay,
  Employee,
  Membership,
  Page,
} from "@/types/outlets";

const card =
  "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#575bd5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#484cba] disabled:opacity-50";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100";

const label =
  "grid gap-1 text-sm font-medium text-slate-700";

function useLoad<T>(
  key: string,
  loader: (signal: AbortSignal) => Promise<T>,
) {
  const [revision, setRevision] = useState(0);

  const [result, setResult] = useState<{
    key: string;
    data?: T;
    error?: string;
  }>({ key: "" });

  const requestKey = `${key}:${revision}`;

  useEffect(() => {
    const controller = new AbortController();

    loader(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, data });
        }
      },
      (error) => {
        if (!controller.signal.aborted) {
          setResult({
            key: requestKey,
            error:
              error instanceof Error
                ? error.message
                : "Request failed.",
          });
        }
      },
    );

    return () => controller.abort();
  }, [requestKey, loader]);

  return {
    data: result.key === requestKey
      ? result.data
      : undefined,
    error: result.key === requestKey
      ? result.error
      : undefined,
    reload: () => setRevision((value) => value + 1),
  };
}

function Feedback({
  error,
  notice,
}: {
  error?: string;
  notice?: string;
}) {
  if (!error && !notice) return null;

  return (
    <p
      role={error ? "alert" : "status"}
      className={`rounded-xl p-3 text-sm ${
        error
          ? "bg-red-50 text-red-700"
          : "bg-emerald-50 text-emerald-700"
      }`}
    >
      {error || notice}
    </p>
  );
}

function Pager({
  meta,
  change,
}: {
  meta: Page<unknown>["meta"];
  change: (page: number) => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="text-slate-500">
        {meta.total} records · Page {meta.current_page} of {meta.last_page}
      </span>
      <div className="flex gap-2">
        <button
          className={button}
          disabled={meta.current_page <= 1}
          onClick={() => change(meta.current_page - 1)}
        >
          <ChevronLeft size={16} /> Previous
        </button>
        <button
          className={button}
          disabled={meta.current_page >= meta.last_page}
          onClick={() => change(meta.current_page + 1)}
        >
          Next <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function Options({
  values,
}: {
  values: Record<string, string>;
}) {
  return Object.entries(values).map(([key, name]) => (
    <option value={key} key={key}>{name}</option>
  ));
}

function Departments({
  options,
}: {
  options: OutletOptions;
}) {
  return options.departments.map((department) => (
    <option
      key={department.public_id}
      value={department.public_id}
    >
      {department.name} ({department.code})
    </option>
  ));
}

function optionalNumber(value: FormDataEntryValue | null) {
  return value === "" || value === null
    ? null
    : Number(value);
}

export default function OutletManagement() {
  const [hotelPage, setHotelPage] = useState(1);
  const [chosen, setChosen] = useState<string | null>(null);

  const hotels = useData<HotelPage<RecordRow>>(
    query("auth/hotels", { page: hotelPage }),
  );

  const hotel = chosen ?? hotels.data?.selected_hotel ?? "";

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#575bd5]">
          Restaurant setup
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          Outlet Management
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Manage restaurants, bars and service operations.
        </p>
      </header>

      <section className={card}>
        <h2 className="mb-3 flex items-center gap-2 font-semibold">
          <Building2 size={20} className="text-[#575bd5]" />
          Property workspace
        </h2>

        <Feedback error={hotels.error} />

        <select
          className={input}
          value={hotel}
          aria-label="Select property"
          onChange={(event) => setChosen(event.target.value)}
        >
          <option value="">Select property</option>

          {hotel && !hotels.data?.data.some(
            (row) => row.id === hotel,
          ) && (
            <option value={hotel}>Selected property</option>
          )}

          {hotels.data?.data.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </select>

        {hotels.data && hotels.data.meta.last_page > 1 && (
          <Pager meta={hotels.data.meta} change={setHotelPage} />
        )}

        {hotels.data?.meta.total === 0 && (
          <p className="mt-3 text-sm text-slate-500">
            No active properties. Register a hotel first.
            <Link
              href="/hotels"
              className="ml-2 font-medium text-[#575bd5]"
            >
              Open hotels
            </Link>
          </p>
        )}
      </section>

      {hotel ? (
        <Workspace key={hotel} hotel={hotel} />
      ) : (
        <section className={`${card} py-14 text-center`}>
          <Store size={40} className="mx-auto text-[#575bd5]" />
          <h2 className="mt-3 font-semibold">Select a property</h2>
        </section>
      )}
    </div>
  );
}

function Workspace({ hotel }: { hotel: string }) {
  const base = `hotels/${hotel}/outlets`;

  const optionsLoader = useCallback(
    (signal: AbortSignal) =>
      outletRequest<{ data: OutletOptions }>(
        `${base}/options`,
        "GET",
        undefined,
        signal,
      ).then((result) => result.data),
    [base],
  );

  const options = useLoad(base, optionsLoader);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");

  const params = new URLSearchParams({
    page: String(page),
    search,
    status,
    type,
  });

  const path = `${base}?${params}`;

  const loader = useCallback(
    (signal: AbortSignal) => outletPage<Outlet>(path, signal),
    [path],
  );

  const directory = useLoad(path, loader);

  const [selected, setSelected] = useState("");
  const [editing, setEditing] =
    useState<Outlet | "new" | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const can = (permission: string) =>
    options.data?.permissions[permission] === true;

  async function save(body: object) {
    if (busy || !editing) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await outletRequest(
        editing === "new"
          ? base
          : `${base}/${editing.public_id}`,
        editing === "new" ? "POST" : "PATCH",
        body,
      );

      setEditing(null);
      setNotice("Outlet saved successfully.");
      directory.reload();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Save failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (options.error) {
    return (
      <section className={card}>
        <Feedback error={options.error} />
        <button className={`${button} mt-3`} onClick={options.reload}>
          Retry
        </button>
      </section>
    );
  }

  if (!options.data) {
    return <section className={card}>Loading outlet workspace...</section>;
  }

  const config = options.data;

  return (
    <div className="space-y-5">
      <Feedback error={error} notice={notice} />

      <div className="grid gap-3 sm:grid-cols-3">
        <section className={card}>
          <Store className="text-[#575bd5]" size={24} />
          <p className="mt-2 text-sm text-slate-500">
            Matching outlets
          </p>
          <p className="text-3xl font-bold">
            {directory.data?.meta.total ?? "—"}
          </p>
        </section>
        <section className={card}>
          <LayoutGrid className="text-[#575bd5]" size={24} />
          <p className="mt-2 text-sm text-slate-500">
            Supported outlet types
          </p>
          <p className="text-3xl font-bold">
            {Object.keys(config.types).length}
          </p>
        </section>
        <section className={card}>
          <Building2 className="text-[#575bd5]" size={24} />
          <p className="mt-2 text-sm text-slate-500">Property</p>
          <p className="text-xl font-bold">{config.hotel.name}</p>
        </section>
      </div>

      <div className="flex flex-wrap gap-2">
        {can("outlets.create") && (
          <button
            className={primary}
            onClick={() => setEditing("new")}
            disabled={busy}
          >
            <Plus size={17} /> Create outlet
          </button>
        )}

        <button className={button} onClick={directory.reload}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {editing && (
        <OutletForm
          key={editing === "new" ? "new" : editing.public_id}
          outlet={editing === "new" ? undefined : editing}
          options={config}
          busy={busy}
          save={save}
          cancel={() => setEditing(null)}
        />
      )}

      <section className={card}>
        <h2 className="font-semibold">Outlet directory</h2>

        <form
          className="my-4 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch(String(
              new FormData(event.currentTarget).get("search") ?? "",
            ));
            setPage(1);
          }}
        >
          <input
            name="search"
            defaultValue={search}
            placeholder="Search outlets..."
            aria-label="Search outlets"
            className={`${input} min-w-[160px] flex-1`}
            maxLength={150}
          />

          <select
            className={`${input} sm:w-auto`}
            value={type}
            aria-label="Outlet type filter"
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All types</option>
            <Options values={config.types} />
          </select>

          <select
            className={`${input} sm:w-auto`}
            value={status}
            aria-label="Outlet status filter"
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button className={button}>
            <Search size={16} /> Search
          </button>
        </form>

        <Feedback error={directory.error} />

        {!directory.data && !directory.error && (
          <p className="py-5 text-sm">Loading outlets...</p>
        )}

        {directory.data?.data.length === 0 && (
          <p className="py-10 text-center text-sm text-slate-500">
            No matching outlets.
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-3">Outlet</th>
                <th className="p-3">Type</th>
                <th className="p-3">Capacity</th>
                <th className="p-3">Status</th>
                <th className="p-3">Operations</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {directory.data?.data.map((row) => (
                <tr key={row.public_id}>
                  <td className="p-3">
                    <button
                      className="font-semibold text-[#575bd5]"
                      onClick={() => setSelected(row.public_id)}
                    >
                      {row.name}
                    </button>
                    <p className="text-xs text-slate-500">
                      {row.code}
                    </p>
                  </td>
                  <td className="p-3">
                    {config.types[row.type] ?? row.type}
                  </td>
                  <td className="p-3">
                    {row.seating_capacity ?? "—"}
                  </td>
                  <td className="p-3 capitalize">{row.status}</td>
                  <td className="p-3 capitalize">
                    {row.operational_status.replaceAll("_", " ")}
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <button
                        className={button}
                        onClick={() => setSelected(row.public_id)}
                      >
                        View
                      </button>
                      {can("outlets.update") && (
                        <button
                          className={button}
                          onClick={() => setEditing(row)}
                        >
                          <Pencil size={14} /> Edit
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {directory.data && (
          <Pager meta={directory.data.meta} change={setPage} />
        )}
      </section>

      {selected && (
        <OutletDetails
          key={selected}
          path={`${base}/${selected}`}
          options={config}
          close={() => setSelected("")}
          changed={directory.reload}
        />
      )}
    </div>
  );
}

function OutletForm({
  outlet,
  options,
  busy,
  save,
  cancel,
}: {
  outlet?: Outlet;
  options: OutletOptions;
  busy: boolean;
  save: (data: object) => void;
  cancel: () => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const department = String(form.get("department") ?? "");

    save({
      name: String(form.get("name")).trim(),
      ...(!outlet ? {
        code: "OUT-" + crypto.randomUUID()
          .replaceAll("-", "")
          .slice(0, 20)
          .toUpperCase(),
      } : {}),
      type: String(form.get("type")),
      phone: String(form.get("phone") ?? "").trim() || null,
      email: String(form.get("email") ?? "").trim() || null,
      seating_capacity: optionalNumber(form.get("capacity")),
      ...(department === "__keep__"
        ? {}
        : { department_public_id: department || null }),
      dine_in_enabled: form.has("dine_in_enabled"),
      takeaway_enabled: form.has("takeaway_enabled"),
      delivery_enabled: form.has("delivery_enabled"),
      qr_ordering_enabled: form.has("qr_ordering_enabled"),
    });
  }

  const currentDepartment = outlet?.department_public_id;

  const departmentAvailable = options.departments.some(
    (department) => department.public_id === currentDepartment,
  );

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">
        {outlet ? "Edit outlet" : "Create outlet"}
      </h2>

      <form method="post" onSubmit={submit} className="mt-4">
        <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">

          <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-xs text-indigo-700 sm:col-span-2">
            {outlet
              ? `Outlet code: ${outlet.code}`
              : "The outlet code will be generated automatically."}
          </div>

          <label className={label}>
            Outlet name *
            <input
              name="name"
              className={input}
              defaultValue={outlet?.name}
              required
              maxLength={150}
            />
          </label>

          

          <label className={label}>
            Outlet type *
            <select
              name="type"
              className={input}
              defaultValue={outlet?.type ?? "restaurant"}
              required
            >
              <Options values={options.types} />
            </select>
          </label>

          <label className={label}>
            Department
            <select
              name="department"
              className={input}
              defaultValue={
                currentDepartment
                  ? departmentAvailable
                    ? currentDepartment
                    : "__keep__"
                  : ""
              }
            >
              <option value="">No department</option>
              {currentDepartment && !departmentAvailable && (
                <option value="__keep__">Keep existing department</option>
              )}
              <Departments options={options} />
            </select>
          </label>

          <label className={label}>
            Phone
            <input
              name="phone"
              className={input}
              type="tel"
              maxLength={30}
              defaultValue={outlet?.phone ?? ""}
            />
          </label>

          <label className={label}>
            Email
            <input
              name="email"
              className={input}
              type="email"
              maxLength={255}
              defaultValue={outlet?.email ?? ""}
            />
          </label>

          <label className={label}>
            Seating capacity
            <input
              name="capacity"
              type="number"
              min={0}
              max={100000}
              className={input}
              defaultValue={outlet?.seating_capacity ?? ""}
            />
          </label>

          

          <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
            {([
              ["dine_in_enabled", "Dine-in"],
              ["takeaway_enabled", "Takeaway"],
              ["delivery_enabled", "Delivery"],
              ["qr_ordering_enabled", "QR ordering"],
            ] as const).map(([key, title]) => (
              <label
                key={key}
                className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm"
              >
                <input
                  type="checkbox"
                  name={key}
                  defaultChecked={outlet?.[key] ?? (key === "dine_in_enabled")}
                />
                {title}
              </label>
            ))}
          </div>

          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className={button} onClick={cancel}>
              Cancel
            </button>
            <button className={primary}>
              {busy ? "Saving..." : "Save outlet"}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}

type Tab = "overview" | "areas" | "stations" | "hours" | "members";

function OutletDetails({
  path,
  options,
  close,
  changed,
}: {
  path: string;
  options: OutletOptions;
  close: () => void;
  changed: () => void;
}) {
  const loader = useCallback(
    (signal: AbortSignal) =>
      outletRequest<{ data: Outlet }>(
        path, "GET", undefined, signal,
      ).then((result) => result.data),
    [path],
  );

  const result = useLoad(path, loader);

  const [tab, setTab] = useState<Tab>("overview");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const can = (permission: string) =>
    options.permissions[permission] === true;

  async function action(
    suffix: string,
    method: string,
    body?: object,
  ) {
    if (busy) return;

    if (!window.confirm("Confirm this outlet operation?")) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await outletRequest(
        `${path}${suffix}`,
        method,
        body,
      );

      changed();

      if (method === "DELETE") {
        close();
      } else {
        result.reload();
        setNotice("Outlet operation completed.");
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Operation failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  const outlet = result.data;

  if (!outlet) {
    return (
      <section className={card}>
        <Feedback error={result.error} />
        {!result.error && <p>Loading outlet...</p>}
        <button className={`${button} mt-3`} onClick={close}>
          Close
        </button>
      </section>
    );
  }

  const tabs: {
    key: Tab;
    name: string;
    icon: typeof Store;
    allowed: boolean;
  }[] = [
    { key: "overview", name: "Overview", icon: Store, allowed: true },
    { key: "areas", name: "Service areas", icon: LayoutGrid, allowed: can("outlets.areas.view") },
    { key: "stations", name: "Stations", icon: ChefHat, allowed: can("outlets.stations.view") },
    { key: "hours", name: "Operating hours", icon: Clock, allowed: can("outlets.hours.view") },
    { key: "members", name: "Employees", icon: Users, allowed: can("outlets.members.view") },
  ];

  return (
    <section className={`${card} space-y-5`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{outlet.name}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {outlet.code} · {options.types[outlet.type]}
          </p>
        </div>
        <button className={button} onClick={close}>Close</button>
      </div>

      <Feedback error={error} notice={notice} />

      <div className="flex flex-wrap gap-2">
        {tabs.filter((item) => item.allowed).map((item) => (
          <button
            key={item.key}
            className={tab === item.key ? primary : button}
            onClick={() => setTab(item.key)}
          >
            <item.icon size={16} /> {item.name}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
            {[
              ["Status", outlet.status],
              ["Operations", outlet.operational_status],
              ["Capacity", outlet.seating_capacity ?? "—"],
              ["Phone", outlet.phone ?? "—"],
              ["Email", outlet.email ?? "—"],
              ["Dine-in", outlet.dine_in_enabled ? "Enabled" : "Disabled"],
              ["Takeaway", outlet.takeaway_enabled ? "Enabled" : "Disabled"],
              ["Delivery", outlet.delivery_enabled ? "Enabled" : "Disabled"],
              ["QR ordering", outlet.qr_ordering_enabled ? "Enabled" : "Disabled"],
            ].map(([key, value]) => (
              <div key={key}>
                <p className="text-xs text-slate-500">{key}</p>
                <p className="mt-1 text-sm font-medium capitalize">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <p className="text-sm">{outlet.description}</p>

          <div className="flex flex-wrap gap-2">
            {outlet.status === "active" && can("outlets.open") &&
              outlet.operational_status !== "open" && (
                <button
                  className={primary}
                  disabled={busy}
                  onClick={() => action("/open", "POST")}
                >
                  Open outlet
                </button>
              )}

            {outlet.operational_status !== "closed" && can("outlets.close") && (
              <button
                className={button}
                disabled={busy}
                onClick={() => action("/close", "POST", { temporary: false })}
              >
                Close outlet
              </button>
            )}

            {outlet.operational_status === "open" && can("outlets.close") && (
              <button
                className={button}
                disabled={busy}
                onClick={() => action("/close", "POST", { temporary: true })}
              >
                Temporary closure
              </button>
            )}

            {outlet.status === "active" && can("outlets.deactivate") && (
              <button
                className={button}
                disabled={busy}
                onClick={() => action("/deactivate", "PATCH")}
              >
                Deactivate
              </button>
            )}

            {outlet.status === "inactive" && can("outlets.activate") && (
              <button
                className={primary}
                disabled={busy}
                onClick={() => action("/activate", "PATCH")}
              >
                Activate
              </button>
            )}

            {outlet.status === "inactive" && can("outlets.archive") && (
              <button
                className={`${button} text-red-700`}
                disabled={busy}
                onClick={() => action("", "DELETE")}
              >
                <Archive size={16} /> Archive
              </button>
            )}
          </div>
        </div>
      )}

      {(tab === "areas" || tab === "stations") &&
        can(`outlets.${tab}.view`) && (
          <Facilities
            key={tab}
            path={`${path}/${tab}`}
            kind={tab}
            options={options}
          />
        )}

      {tab === "hours" && can("outlets.hours.view") && (
        <Hours path={`${path}/hours`} options={options} />
      )}

      {tab === "members" && can("outlets.members.view") && (
        <Members path={path} options={options} />
      )}
    </section>
  );
}

function Facilities({
  path,
  kind,
  options,
}: {
  path: string;
  kind: "areas" | "stations";
  options: OutletOptions;
}) {
  const [page, setPage] = useState(1);
  const [editing, setEditing] =
    useState<Facility | "new" | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loader = useCallback(
    (signal: AbortSignal) =>
      outletPage<Facility>(`${path}?page=${page}`, signal),
    [path, page],
  );

  const list = useLoad(`${path}:${page}`, loader);

  const can = (action: string) =>
    options.permissions[`outlets.${kind}.${action}`] === true;

  const area = kind === "areas";
  const types = area ? options.area_types : options.station_types;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy || !editing) return;

    const form = new FormData(event.currentTarget);

    if (!form.get("code")) {
      form.set(
        "code",
        (area ? "AREA-" : "STN-") +
          crypto.randomUUID()
            .replaceAll("-", "")
            .slice(0, 20)
            .toUpperCase(),
      );
    }


    const department = String(form.get("department") ?? "");

    const body = {
      name: String(form.get("name")).trim(),
      code: String(form.get("code")).trim().toUpperCase(),
      type: String(form.get("type")),
      status: String(form.get("status")),
      ...(area
        ? {
            capacity: optionalNumber(form.get("capacity")),
            sort_order: Number(form.get("sort_order") ?? 0),
          }
        : {
            default_preparation_minutes: optionalNumber(form.get("minutes")),
            ...(department === "__keep__"
              ? {}
              : { department_public_id: department || null }),
          }),
    };

    setBusy(true);
    setError("");

    try {
      await outletRequest(
        editing === "new" ? path : `${path}/${editing.public_id}`,
        editing === "new" ? "POST" : "PUT",
        body,
      );

      setEditing(null);
      list.reload();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Save failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function archive(row: Facility) {
    if (busy || !window.confirm(`Archive ${row.name}?`)) return;

    setBusy(true);
    setError("");

    try {
      await outletRequest(`${path}/${row.public_id}`, "DELETE");
      list.reload();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Archive failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  const current = editing === "new" ? undefined : editing ?? undefined;

  return (
    <div className="space-y-4">
      <Feedback error={error || list.error} />

      {can("create") && (
        <button className={primary} onClick={() => setEditing("new")}>
          <Plus size={16} /> Add {area ? "service area" : "station"}
        </button>
      )}

      {editing && (
        <form
          key={current?.public_id ?? "new"}
          method="post"
          onSubmit={save}
          className="rounded-xl border border-slate-200 p-4"
        >
          <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
            <input
              type="hidden"
              name="code"
              value={
                current?.code ??
                ""
              }
            />


            <label className={label}>
              Name *
              <input
                name="name"
                className={input}
                defaultValue={current?.name}
                maxLength={150}
                required
              />
            </label>

            

            <label className={label}>
              Type
              <select
                name="type"
                className={input}
                defaultValue={current?.type ?? Object.keys(types)[0]}
              >
                <Options values={types} />
              </select>
            </label>

            <label className={label}>
              Status
              <select
                name="status"
                className={input}
                defaultValue={current?.status ?? "active"}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>

            {area ? (
              <>
                <label className={label}>
                  Capacity
                  <input
                    name="capacity"
                    type="number"
                    min={0}
                    max={100000}
                    className={input}
                    defaultValue={current?.capacity ?? ""}
                  />
                </label>
                <label className={label}>
                  Sort order
                  <input
                    name="sort_order"
                    type="number"
                    min={0}
                    max={100000}
                    className={input}
                    defaultValue={current?.sort_order ?? 0}
                  />
                </label>
              </>
            ) : (
              <>
                <label className={label}>
                  Preparation minutes
                  <input
                    name="minutes"
                    type="number"
                    min={1}
                    max={240}
                    className={input}
                    defaultValue={current?.default_preparation_minutes ?? ""}
                  />
                </label>

                <label className={label}>
                  Department
                  <select
                    name="department"
                    className={input}
                    defaultValue={current ? "__keep__" : ""}
                  >
                    {current && (
                      <option value="__keep__">Keep existing department</option>
                    )}
                    <option value="">No department</option>
                    <Departments options={options} />
                  </select>
                </label>
              </>
            )}

            

            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                className={button}
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button className={primary}>Save</button>
            </div>
          </fieldset>
        </form>
      )}

      {!list.data && !list.error && <p>Loading...</p>}

      {list.data?.data.length === 0 && (
        <p className="py-5 text-sm text-slate-500">
          No records registered.
        </p>
      )}

      {list.data?.data.map((row) => (
        <div
          key={row.public_id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
        >
          <div>
            <p className="font-semibold">{row.name}</p>
            <p className="text-xs text-slate-500">
              {row.code} · {types[row.type]} · {row.status}
            </p>
            <p className="mt-1 text-sm">
              {area
                ? `Capacity: ${row.capacity ?? "—"}`
                : `Preparation: ${row.default_preparation_minutes ?? "—"} minutes`}
            </p>
          </div>

          <div className="flex gap-2">
            {can("update") && (
              <button
                className={button}
                disabled={busy}
                onClick={() => setEditing(row)}
              >
                Edit
              </button>
            )}

            {can("archive") && row.status === "inactive" && (
              <button
                className={`${button} text-red-700`}
                disabled={busy}
                onClick={() => archive(row)}
              >
                Archive
              </button>
            )}
          </div>
        </div>
      ))}

      {list.data && (
        <Pager meta={list.data.meta} change={setPage} />
      )}
    </div>
  );
}

function Hours({
  path,
  options,
}: {
  path: string;
  options: OutletOptions;
}) {
  const loader = useCallback(
    (signal: AbortSignal) =>
      outletRequest<{ data: ScheduleDay[] }>(
        path, "GET", undefined, signal,
      ).then((result) => result.data),
    [path],
  );

  const result = useLoad(path, loader);

  const [draft, setDraft] = useState<ScheduleDay[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const editable = options.permissions["outlets.hours.update"];

  const schedule = draft ?? Array.from({ length: 7 }, (_, index) => {
    const existing = result.data?.find(
      (day) => Number(day.day_of_week) === index + 1,
    );

    return {
      day_of_week: index + 1,
      is_closed: existing?.is_closed ?? true,
      is_open_24_hours: existing?.is_open_24_hours ?? false,
      opens_at: existing?.opens_at?.slice(0, 5) ?? null,
      closes_at: existing?.closes_at?.slice(0, 5) ?? null,
    };
  });

  function update(index: number, data: Partial<ScheduleDay>) {
    setDraft(schedule.map(
      (day, current) => current === index
        ? { ...day, ...data }
        : day,
    ));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editable || busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await outletRequest(path, "PUT", { schedule });
      setDraft(null);
      setNotice("Operating hours saved.");
      result.reload();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Schedule update failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!result.data) {
    return (
      <div>
        <Feedback error={result.error} />
        {!result.error && <p>Loading schedule...</p>}
        <button className={button} onClick={result.reload}>Refresh</button>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={save} className="space-y-4">
      <Feedback error={error} notice={notice} />

      <p className="text-sm text-slate-500">
        Times follow the property timezone. Overnight schedules are supported.
      </p>

      <fieldset disabled={!editable || busy} className="space-y-3">
        {schedule.map((day, index) => (
          <div
            key={day.day_of_week}
            className="grid items-center gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-4"
          >
            <span className="text-sm font-semibold">
              {options.days[String(day.day_of_week)]}
            </span>

            <select
              className={input}
              aria-label={`Day ${day.day_of_week} operation`}
              value={
                day.is_closed
                  ? "closed"
                  : day.is_open_24_hours
                    ? "all"
                    : "scheduled"
              }
              onChange={(event) => {
                const mode = event.target.value;

                update(index, {
                  is_closed: mode === "closed",
                  is_open_24_hours: mode === "all",
                  opens_at: mode === "scheduled"
                    ? day.opens_at ?? "07:00"
                    : null,
                  closes_at: mode === "scheduled"
                    ? day.closes_at ?? "22:00"
                    : null,
                });
              }}
            >
              <option value="closed">Closed</option>
              <option value="all">Open 24 hours</option>
              <option value="scheduled">Scheduled hours</option>
            </select>

            <input
              type="time"
              className={input}
              aria-label={`Day ${day.day_of_week} opening time`}
              value={day.opens_at ?? ""}
              disabled={day.is_closed || day.is_open_24_hours}
              required={!day.is_closed && !day.is_open_24_hours}
              onChange={(event) =>
                update(index, { opens_at: event.target.value })
              }
            />

            <input
              type="time"
              className={input}
              aria-label={`Day ${day.day_of_week} closing time`}
              value={day.closes_at ?? ""}
              disabled={day.is_closed || day.is_open_24_hours}
              required={!day.is_closed && !day.is_open_24_hours}
              onChange={(event) =>
                update(index, { closes_at: event.target.value })
              }
            />
          </div>
        ))}

        {editable && (
          <button className={primary} disabled={!draft || busy}>
            {busy ? "Saving..." : "Save weekly schedule"}
          </button>
        )}
      </fieldset>
    </form>
  );
}

function Members({
  path,
  options,
}: {
  path: string;
  options: OutletOptions;
}) {
  const [page, setPage] = useState(1);
  const [employeePage, setEmployeePage] = useState(1);
  const [search, setSearch] = useState("");
  const [assignment, setAssignment] = useState("employee");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const canAssign = options.permissions["outlets.members.assign"];
  const canRemove = options.permissions["outlets.members.remove"];

  const loader = useCallback(
    (signal: AbortSignal) =>
      outletPage<Membership>(`${path}/members?page=${page}`, signal),
    [path, page],
  );

  const list = useLoad(`${path}:members:${page}`, loader);

  const params = new URLSearchParams({
    page: String(employeePage),
    search,
  });

  const employeePath = `${path}/eligible-employees?${params}`;

  const employeeLoader = useCallback(
    (signal: AbortSignal) =>
      canAssign
        ? outletPage<Employee>(employeePath, signal)
        : Promise.resolve({
            data: [] as Employee[],
            meta: { current_page: 1, last_page: 1, total: 0 },
          }),
    [employeePath, canAssign],
  );

  const employees = useLoad(employeePath, employeeLoader);

  async function mutate(userId: number, remove = false) {
    if (busy) return;

    if (remove && !window.confirm("Remove this outlet assignment?")) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await outletRequest(
        `${path}/members${remove ? `/${userId}` : ""}`,
        remove ? "DELETE" : "POST",
        remove
          ? undefined
          : {
              user_id: userId,
              assignment_type: assignment,
            },
      );

      list.reload();
      employees.reload();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Assignment failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <Feedback error={error || list.error} />

      <h3 className="font-semibold">Assigned employees</h3>

      {list.data?.data.length === 0 && (
        <p className="text-sm text-slate-500">No active assignments.</p>
      )}

      {list.data?.data.map((row) => (
        <div
          key={row.user_id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
        >
          <div>
            <p className="font-medium">
              {row.user?.name ?? `Employee ${row.user_id}`}
            </p>
            <p className="text-xs capitalize text-slate-500">
              {row.assignment_type} · {row.user?.email}
            </p>
          </div>

          {canRemove && (
            <button
              className={`${button} text-red-700`}
              disabled={busy}
              onClick={() => mutate(row.user_id, true)}
            >
              Remove
            </button>
          )}
        </div>
      ))}

      {list.data && <Pager meta={list.data.meta} change={setPage} />}

      {canAssign && (
        <div className="space-y-3 border-t border-slate-200 pt-5">
          <h3 className="font-semibold">Assign hotel employee</h3>

          <p className="text-xs text-slate-500">
            Outlet assignments do not automatically grant security permissions.
          </p>

          <Feedback error={employees.error} />

          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setSearch(String(
                new FormData(event.currentTarget).get("search") ?? "",
              ));
              setEmployeePage(1);
            }}
          >
            <input
              name="search"
              className={input}
              placeholder="Search hotel employees"
              aria-label="Search eligible employees"
              defaultValue={search}
              maxLength={150}
            />

            <button className={button}>Search</button>
          </form>

          <label className={label}>
            Assignment type
            <select
              className={input}
              value={assignment}
              onChange={(event) => setAssignment(event.target.value)}
            >
              {options.assignment_types.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          {employees.data?.data.length === 0 && (
            <p className="py-4 text-sm text-slate-500">
              No eligible hotel employees.
            </p>
          )}

          {employees.data?.data.map((employee) => (
            <div
              key={employee.user_id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-3"
            >
              <div>
                <p className="text-sm font-semibold">{employee.name}</p>
                <p className="text-xs text-slate-500">{employee.email}</p>
                <p className="text-xs capitalize text-slate-500">
                  {employee.assignment_type ?? "Not assigned"}
                </p>
              </div>

              <button
                className={button}
                disabled={
                  busy ||
                  employee.assignment_type === assignment
                }
                onClick={() => mutate(employee.user_id)}
              >
                {employee.assignment_type ? "Update assignment" : "Assign"}
              </button>
            </div>
          ))}

          {employees.data && (
            <Pager
              meta={employees.data.meta}
              change={setEmployeePage}
            />
          )}
        </div>
      )}
    </div>
  );
}
