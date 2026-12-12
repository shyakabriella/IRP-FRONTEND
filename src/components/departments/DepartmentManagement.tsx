"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

import {
  Network,
  Plus,
  Search,
  RefreshCw,
  Building2,
  Users,
  ShieldCheck,
  Layers,
  Pencil,
  Archive,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import {
  useData,
  query,
  type Page as HotelPage,
  type RecordRow,
} from "@/components/module01/client";

type Department = {
  id: number;
  public_id: string;
  parent_id: number | null;
  department_template_id: number | null;
  name: string;
  code: string;
  description: string | null;
  status: string;
  sort_order: number;
};

type Template = {
  id: number;
  name: string;
  code: string;
  category: string;
  description: string;
};

type Assignment = {
  user_id: number;
  name: string;
  status: string;
  account_status: string;
};

type Employee = {
  user_id: number;
  name: string;
  is_department_member: boolean | number;
  is_department_manager: boolean | number;
};

type Page<T> = {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
  };
};

type Workspace = {
  hotel: {
    id: string;
    name: string;
    status: string;
  };
  permissions: Record<string, boolean>;
  stats: {
    total: number;
    active: number;
    inactive: number;
  };
  departments: Page<Department>;
  parents: Pick<Department, "id" | "public_id" | "parent_id" | "name" | "code">[];
  parents_truncated: boolean;
  templates: Template[];
  selected: Department | null;
  members: Page<Assignment> | null;
  managers: Page<Assignment> | null;
  employees: Page<Employee> | null;
};

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#575bd5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#484cba] disabled:opacity-50";

const button =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#575bd5] focus:ring-2 focus:ring-indigo-100";

const card =
  "rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";

async function request<T>(
  path: string,
  method = "GET",
  body?: object,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api/departments/${path}`, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    signal,
    headers: body
      ? { "Content-Type": "application/json" }
      : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401) {
    window.location.replace("/login");
    throw new Error("Your session has expired.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const errors = payload?.errors
      ? Object.values(payload.errors).flat().filter(
          (value): value is string => typeof value === "string",
        )
      : [];

    throw new Error(
      errors.join(" ") ||
      payload?.message ||
      "The request failed.",
    );
  }

  return payload as T;
}

function Pager({
  meta,
  change,
}: {
  meta: Page<unknown>["meta"];
  change: (page: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
      <span className="text-slate-500">
        {meta.total} records · Page {meta.current_page} of {meta.last_page}
      </span>
      <div className="flex gap-2">
        <button
          className={button}
          disabled={meta.current_page <= 1}
          onClick={() => change(meta.current_page - 1)}
        >
          <ChevronLeft size={16} />
          Previous
        </button>
        <button
          className={button}
          disabled={meta.current_page >= meta.last_page}
          onClick={() => change(meta.current_page + 1)}
        >
          Next
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export default function DepartmentManagement() {
  const [hotelPage, setHotelPage] = useState(1);

  const hotels = useData<HotelPage<RecordRow>>(
    query("auth/hotels", { page: hotelPage }),
  );

  const [chosen, setChosen] = useState("");

  const hotel =
    chosen ||
    hotels.data?.selected_hotel ||
    "";

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#575bd5]">
          Administration
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          Departments
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Manage department structure, employees and managers.
        </p>
      </div>

      <section className={card}>
        <div className="mb-3 flex items-center gap-2">
          <Building2 className="text-[#575bd5]" size={20} />
          <h2 className="font-semibold">Property workspace</h2>
        </div>

        {hotels.error && (
          <p role="alert" className="text-sm text-red-700">
            {hotels.error}
          </p>
        )}

        <select
          aria-label="Department property"
          className={input}
          value={hotel}
          onChange={(event) => setChosen(event.target.value)}
        >
          <option value="">Select hotel</option>

          {hotel &&
            !hotels.data?.data.some((row) => row.id === hotel) && (
              <option value={hotel}>Selected property</option>
            )}

          {hotels.data?.data.map((row) => (
            <option value={row.id} key={row.id}>
              {row.name}
            </option>
          ))}
        </select>

        {hotels.data && hotels.data.meta.last_page > 1 && (
          <div className="mt-3">
            <Pager meta={hotels.data.meta} change={setHotelPage} />
          </div>
        )}

        {hotels.data?.meta.total === 0 && (
          <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">
            No active hotels are available. Register or activate a
            hotel before creating departments.
            <Link href="/hotels" className="ml-2 font-medium text-[#575bd5]">
              Open hotels
            </Link>
          </div>
        )}
      </section>

      {hotel ? (
        <WorkspacePanel key={hotel} hotel={hotel} />
      ) : (
        <section className={`${card} py-12 text-center`}>
          <Network size={36} className="mx-auto text-[#575bd5]" />
          <h2 className="mt-3 font-semibold">Select a property</h2>
          <p className="mt-2 text-sm text-slate-500">
            Departments belong to individual hotels.
          </p>
        </section>
      )}
    </div>
  );
}

function WorkspacePanel({ hotel }: { hotel: string }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState("");
  const [revision, setRevision] = useState(0);

  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeePage, setEmployeePage] = useState(1);
  const [memberPage, setMemberPage] = useState(1);
  const [managerPage, setManagerPage] = useState(1);

  const [editing, setEditing] = useState<Department | "new" | null>(null);
  const [initializing, setInitializing] = useState(false);
  const [codes, setCodes] = useState<string[]>([]);
  const [hierarchy, setHierarchy] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [result, setResult] = useState<{
    key: string;
    data?: Workspace;
    error?: string;
  }>({ key: "" });

  const params = new URLSearchParams({
    page: String(page),
    search,
    status,
    employee_search: employeeSearch,
    employee_page: String(employeePage),
    member_page: String(memberPage),
    manager_page: String(managerPage),
  });

  if (selected) params.set("department", selected);

  const path = `hotels/${hotel}/department-workspace?${params}`;
  const base = `hotels/${hotel}/departments`;
  const key = `${path}:${revision}`;

  useEffect(() => {
    const controller = new AbortController();

    request<{ data: Workspace }>(
      path,
      "GET",
      undefined,
      controller.signal,
    ).then(
      ({ data }) => {
        if (!controller.signal.aborted) {
          setResult({ key, data });
        }
      },
      (cause) => {
        if (!controller.signal.aborted) {
          setResult({ key, error: cause.message });
        }
      },
    );

    return () => controller.abort();
  }, [path, key]);

  const current = result.key === key ? result : null;
  const data = current?.data;

  const can = (permission: string) =>
    data?.permissions[permission] === true;

  function refresh() {
    setRevision((value) => value + 1);
  }

  function selectDepartment(id: string) {
    setSelected(id);
    setEmployeePage(1);
    setMemberPage(1);
    setManagerPage(1);
    setEmployeeSearch("");
    setEditing(null);
  }

  async function mutate(
    path: string,
    method: string,
    body: object | undefined,
    message: string,
    after?: () => void,
  ) {
    if (busy) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await request(path, method, body);

      setNotice(message);
      after?.();
      refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Operation failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  function lifecycle(
    department: Department,
    action: "activate" | "deactivate" | "archive",
  ) {
    if (!window.confirm(
      `${action.charAt(0).toUpperCase()}${action.slice(1)} ${department.name}?`,
    )) return;

    const target = `${base}/${department.public_id}`;

    void mutate(
      action === "archive" ? target : `${target}/${action}`,
      action === "archive" ? "DELETE" : "PATCH",
      undefined,
      `Department ${action === "archive" ? "archived" : action === "activate" ? "activated" : "deactivated"}.`,
      () => {
        if (action === "archive") setSelected("");
      },
    );
  }

  function assignment(
    type: "members" | "managers",
    userId: number,
    remove = false,
  ) {
    if (!selected) return;

    if (remove && !window.confirm(
      `Remove this ${type === "members" ? "member" : "manager"} assignment?`,
    )) return;

    void mutate(
      `${base}/${selected}/${type}${remove ? `/${userId}` : ""}`,
      remove ? "DELETE" : "POST",
      remove ? undefined : { user_id: userId },
      remove ? "Assignment removed." : "Assignment saved.",
    );
  }

  if (!current) {
    return <section className={card}>Loading departments...</section>;
  }

  if (!data) {
    return (
      <section className={card}>
        <p role="alert" className="text-sm text-red-700">
          {current.error || "Department workspace is unavailable."}
        </p>
        <button className={`${button} mt-3`} onClick={refresh}>
          Retry
        </button>
        {selected && (
          <button className={`${button} mt-3 ml-2`} onClick={() => setSelected("")}>
            Back to directory
          </button>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {(error || notice) && (
        <div
          role={error ? "alert" : "status"}
          className={`rounded-xl border p-4 text-sm ${
            error
              ? "border-red-100 bg-red-50 text-red-700"
              : "border-emerald-100 bg-emerald-50 text-emerald-700"
          }`}
        >
          {error || notice}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Departments", data.stats.total],
          ["Active", data.stats.active],
          ["Inactive", data.stats.inactive],
          ["Available templates", data.templates.length],
        ].map(([label, value]) => (
          <section className={card} key={label}>
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {value}
            </p>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {can("departments.create") && (
          <button
            className={primary}
            disabled={busy}
            onClick={() => {
              setEditing("new");
              setInitializing(false);
            }}
          >
            <Plus size={18} /> Create department
          </button>
        )}

        {can("departments.create") &&
          can("department-templates.view") && (
            <button
              className={button}
              disabled={busy}
              onClick={() => {
                setInitializing(!initializing);
                setEditing(null);
              }}
            >
              <Layers size={18} /> Initialize templates
            </button>
          )}

        <button
          className={button}
          onClick={() => setHierarchy(!hierarchy)}
        >
          <Network size={17} />
          {hierarchy ? "Hide hierarchy" : "View hierarchy"}
        </button>

        <button className={button} onClick={refresh}>
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      {editing !== null && (
        <DepartmentForm
          key={editing === "new" ? "new" : editing.public_id}
          department={editing === "new" ? undefined : editing}
          workspace={data}
          busy={busy}
          cancel={() => setEditing(null)}
          save={(body) =>
            mutate(
              editing === "new" ? base : `${base}/${editing.public_id}`,
              editing === "new" ? "POST" : "PATCH",
              body,
              "Department saved.",
              () => setEditing(null),
            )
          }
        />
      )}

      {initializing && (
        <section className={card}>
          <h2 className="font-semibold">Initialize standard departments</h2>

          <p className="mt-2 text-sm text-slate-500">
            Choose the departments this property needs.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.templates.map((template) => (
              <label
                key={template.id}
                className="flex gap-3 rounded-xl border border-slate-200 p-3"
              >
                <input
                  type="checkbox"
                  checked={codes.includes(template.code)}
                  disabled={busy}
                  onChange={(event) =>
                    setCodes((previous) =>
                      event.target.checked
                        ? [...previous, template.code]
                        : previous.filter((code) => code !== template.code),
                    )
                  }
                />
                <span>
                  <span className="block text-sm font-medium">
                    {template.name}
                  </span>
                  <span className="text-xs text-slate-500">
                    {template.code} · {template.category}
                  </span>
                </span>
              </label>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              className={button}
              disabled={busy}
              onClick={() => setCodes(data.templates.map((item) => item.code))}
            >
              Select all
            </button>

            <button
              className={button}
              disabled={busy}
              onClick={() => setCodes([])}
            >
              Clear
            </button>

            <button
              className={primary}
              disabled={busy || !codes.length}
              onClick={() =>
                mutate(
                  `${base}/initialize`,
                  "POST",
                  { codes },
                  "Department initialization completed.",
                  () => {
                    setCodes([]);
                    setInitializing(false);
                  },
                )
              }
            >
              Initialize {codes.length} departments
            </button>
          </div>
        </section>
      )}

      {hierarchy && (
        <section className={card}>
          <h2 className="font-semibold">Active department hierarchy</h2>

          {data.parents_truncated && (
            <p className="mt-2 text-sm text-amber-700">
              Showing up to 500 active departments.
            </p>
          )}

          <div className="mt-4 space-y-2">
            {data.parents.map((department) => {
              const parent = data.parents.find(
                (item) => item.id === department.parent_id,
              );

              return (
                <button
                  key={department.id}
                  className="block w-full rounded-lg border border-slate-100 p-3 text-left text-sm hover:bg-indigo-50"
                  onClick={() => selectDepartment(department.public_id)}
                >
                  {parent && (
                    <span className="text-slate-500">
                      {parent.name} /{" "}
                    </span>
                  )}
                  <span className="font-medium">{department.name}</span>
                  <span className="ml-2 text-xs text-slate-400">
                    {department.code}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className={card}>
        <h2 className="font-semibold">Department directory</h2>

        <form
          className="my-4 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch(String(
              new FormData(event.currentTarget).get("search") ?? "",
            ).trim());
            setPage(1);
          }}
        >
          <input
            className={`${input} min-w-[180px] flex-1`}
            name="search"
            maxLength={100}
            defaultValue={search}
            placeholder="Search departments..."
            aria-label="Search departments"
          />

          <select
            className={`${input} sm:w-auto`}
            aria-label="Department status"
            value={status}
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

        {data.departments.data.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No matching departments.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-3">Department</th>
                  <th className="p-3">Code</th>
                  <th className="p-3">Parent</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {data.departments.data.map((department) => (
                  <tr key={department.public_id}>
                    <td className="p-3">
                      <button
                        className="font-semibold text-[#575bd5]"
                        onClick={() => selectDepartment(department.public_id)}
                      >
                        {department.name}
                      </button>
                      <p className="mt-1 text-xs text-slate-500">
                        {department.description}
                      </p>
                    </td>

                    <td className="p-3">{department.code}</td>

                    <td className="p-3">
                      {data.parents.find(
                        (item) => item.id === department.parent_id,
                      )?.name ?? (department.parent_id ? "Parent department" : "—")}
                    </td>

                    <td className="p-3 capitalize">
                      {department.status}
                    </td>

                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          className={button}
                          onClick={() => selectDepartment(department.public_id)}
                        >
                          View
                        </button>

                        {can("departments.update") && (
                          <button
                            className={button}
                            disabled={busy}
                            onClick={() => {
                              setEditing(department);
                              setInitializing(false);
                            }}
                          >
                            <Pencil size={15} /> Edit
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pager meta={data.departments.meta} change={setPage} />
      </section>

      {data.selected && (
        <section className={`${card} space-y-5`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{data.selected.name}</h2>
              <p className="text-sm text-slate-500">
                {data.selected.code} · {data.selected.status}
              </p>
              <p className="mt-2 text-sm">{data.selected.description}</p>
            </div>

            <button
              className={button}
              aria-label="Close department details"
              onClick={() => setSelected("")}
            >
              <X size={17} />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {data.selected.status === "active" &&
              can("departments.deactivate") && (
                <button
                  className={button}
                  disabled={busy}
                  onClick={() => lifecycle(data.selected!, "deactivate")}
                >
                  Deactivate
                </button>
              )}

            {data.selected.status === "inactive" &&
              can("departments.activate") && (
                <button
                  className={button}
                  disabled={busy}
                  onClick={() => lifecycle(data.selected!, "activate")}
                >
                  Activate
                </button>
              )}

            {can("departments.archive") && (
              <button
                className={`${button} text-red-700`}
                disabled={busy}
                onClick={() => lifecycle(data.selected!, "archive")}
              >
                <Archive size={16} /> Archive department
              </button>
            )}
          </div>

          {data.members && (
            <AssignmentList
              title="Department employees"
              rows={data.members}
              busy={busy}
              canRemove={can("departments.members.remove")}
              remove={(id) => assignment("members", id, true)}
              change={setMemberPage}
            />
          )}

          {data.managers && (
            <AssignmentList
              title="Department managers"
              rows={data.managers}
              busy={busy}
              canRemove={can("departments.managers.remove")}
              remove={(id) => assignment("managers", id, true)}
              change={setManagerPage}
            />
          )}

          {data.employees && data.selected.status === "active" && (
            <div className="rounded-xl border border-slate-200 p-4">
              <h3 className="flex items-center gap-2 font-semibold">
                <Users size={18} /> Eligible hotel employees
              </h3>

              <p className="mt-2 text-xs text-slate-500">
                Only active hotel members can be assigned. Managers
                must first belong to this department.
              </p>

              <form
                className="my-3 flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  setEmployeeSearch(String(
                    new FormData(event.currentTarget).get("employee") ?? "",
                  ).trim());
                  setEmployeePage(1);
                }}
              >
                <input
                  className={input}
                  name="employee"
                  defaultValue={employeeSearch}
                  maxLength={100}
                  aria-label="Search eligible employees"
                  placeholder="Search hotel employees"
                />
                <button className={button}>Search</button>
              </form>

              {!data.employees.data.length && (
                <p className="py-3 text-sm text-slate-500">
                  No eligible employees. Assign users to this hotel first.
                </p>
              )}

              {data.employees.data.map((employee) => (
                <div
                  key={employee.user_id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-3"
                >
                  <span className="text-sm font-medium">
                    {employee.name}
                  </span>

                  <div className="flex flex-wrap gap-2">
                    {!employee.is_department_member &&
                      can("departments.members.assign") && (
                        <button
                          className={button}
                          disabled={busy}
                          onClick={() => assignment("members", employee.user_id)}
                        >
                          Assign employee
                        </button>
                      )}

                    {!!employee.is_department_member &&
                      !employee.is_department_manager &&
                      can("departments.managers.assign") && (
                        <button
                          className={button}
                          disabled={busy}
                          onClick={() => assignment("managers", employee.user_id)}
                        >
                          <ShieldCheck size={15} /> Assign manager
                        </button>
                      )}

                    {!!employee.is_department_manager && (
                      <span className="text-xs font-medium text-emerald-700">
                        Department manager
                      </span>
                    )}
                  </div>
                </div>
              ))}

              <Pager meta={data.employees.meta} change={setEmployeePage} />
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function DepartmentForm({
  department,
  workspace,
  busy,
  save,
  cancel,
}: {
  department?: Department;
  workspace: Workspace;
  busy: boolean;
  save: (body: object) => void;
  cancel: () => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const parent = String(form.get("parent_public_id") ?? "");

    save({
      name: String(form.get("name") ?? "").trim(),
      code: String(form.get("code") ?? "").trim().toUpperCase(),
      description: String(form.get("description") ?? "").trim() || null,
      ...(
        department?.parent_id &&
        !workspace.parents.some(
          (item) => item.id === department.parent_id
        ) &&
        parent === "__keep_existing__"
          ? {}
          : { parent_public_id: parent || null }
      ),
    });
  }

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">
        {department ? "Edit department" : "Create department"}
      </h2>

      <form onSubmit={submit} method="post" className="mt-4">
        <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            Department name *
            <input
              name="name"
              className={input}
              defaultValue={department?.name}
              required
              maxLength={150}
            />
          </label>

          <label className="grid gap-1 text-sm">
            Department code *
            <input
              name="code"
              className={input}
              defaultValue={department?.code}
              required
              maxLength={30}
              pattern="[A-Za-z0-9_-]+"
            />
          </label>

          <label className="grid gap-1 text-sm sm:col-span-2">
            Parent department
            <select
              name="parent_public_id"
              className={input}
              defaultValue={
                workspace.parents.find(
                  (parent) => parent.id === department?.parent_id
                )?.public_id ?? (department?.parent_id ? "__keep_existing__" : "")
              }
            >
              <option value="">No parent department</option>

              {department?.parent_id &&
                !workspace.parents.some(
                  (parent) => parent.id === department.parent_id,
                ) && (
                  <option value="__keep_existing__">
                    Existing parent department
                  </option>
                )}

              {workspace.parents.filter(
                (parent) => parent.id !== department?.id,
              ).map((parent) => (
                <option key={parent.id} value={parent.public_id}>
                  {parent.name}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 text-sm sm:col-span-2">
            Description
            <textarea
              name="description"
              className={input}
              defaultValue={department?.description ?? ""}
              rows={4}
              maxLength={5000}
            />
          </label>

          <div className="flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              className={button}
              onClick={cancel}
            >
              Cancel
            </button>
            <button className={primary}>
              {busy ? "Saving..." : "Save department"}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  );
}

function AssignmentList({
  title,
  rows,
  busy,
  canRemove,
  remove,
  change,
}: {
  title: string;
  rows: Page<Assignment>;
  busy: boolean;
  canRemove: boolean;
  remove: (id: number) => void;
  change: (page: number) => void;
}) {
  return (
    <section className="rounded-xl border border-slate-200 p-4">
      <h3 className="font-semibold">{title}</h3>

      {!rows.data.length && (
        <p className="py-4 text-sm text-slate-500">
          No assignments.
        </p>
      )}

      {rows.data.map((row) => (
        <div
          key={row.user_id}
          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-3"
        >
          <div>
            <p className="text-sm font-medium">{row.name}</p>
            <p className="text-xs capitalize text-slate-500">
              Assignment: {row.status} · Account: {row.account_status}
            </p>
          </div>

          {canRemove && row.status === "active" && (
            <button
              className={`${button} text-red-700`}
              disabled={busy}
              onClick={() => remove(row.user_id)}
            >
              Remove
            </button>
          )}
        </div>
      ))}

      <Pager meta={rows.meta} change={change} />
    </section>
  );
}
