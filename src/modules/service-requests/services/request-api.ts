export interface ServiceRecord {
  public_id: string;
  request_type: string;
  status: string;
  priority: string;
  customer_note?: string | null;
  staff_note?: string | null;
  requested_at: string;
  acknowledged_at?: string | null;
  completed_at?: string | null;
  escalated_at?: string | null;
  response_due_at?: string | null;
  response_time_seconds?: number | null;
  is_overdue: boolean;
  closure_reason?: string | null;
  acknowledged_by?: string | null;
  session?: {
    public_id: string;
    status: string;
    table?: {
      public_id: string;
      name: string;
      code: string;
    } | null;
  };
  participant?: {
    display_name?: string | null;
  };
}

export interface Outlet {
  public_id: string;
  name: string;
  status: string;
  operational_status: string;
}

export interface Options {
  types: Record<string, string>;
  statuses: string[];
  priorities: string[];
  permissions: Record<string, boolean>;
  transitions: Record<string, string[]>;
  active_statuses: string[];
  terminal_statuses: string[];
  schedule_enabled: boolean;
}

export interface Statistics {
  total: number;
  active: number;
  overdue: number;
  escalated: number;
  urgent: number;
  by_status: Record<string, number>;
  by_priority: Record<string, number>;
}

export interface HistoryRecord {
  actor_type: string;
  performed_by?: string | null;
  event: string;
  previous_status?: string | null;
  new_status?: string | null;
  reason?: string | null;
  created_at: string;
}

export interface Page<T> {
  data: T[];
  current_page?: number;
  last_page?: number;
  total?: number;
  meta?: {
    current_page: number;
    last_page: number;
    total: number;
  };
}

export async function serviceRequest<T>(
  path: string,
  method = "GET",
  data?: object,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(
    `/api/service-requests/${path}`,
    {
      method,
      signal,
      cache: "no-store",
      headers: data
        ? { "Content-Type": "application/json" }
        : undefined,
      body: data ? JSON.stringify(data) : undefined,
    },
  );

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message ?? "Unable to process service request.",
    );
  }

  return result as T;
}
