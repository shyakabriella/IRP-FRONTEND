export type SessionStatus =
  | "pending"
  | "active"
  | "payment_pending"
  | "completed"
  | "cancelled"
  | "expired";

export interface SessionPage<T> {
  data: T[];

  meta: {
    current_page: number;
    last_page: number;
    total: number;
  };
}

export interface SessionOutlet {
  public_id: string;
  name: string;
  code: string;
  status: string;
  operational_status: string;
}

export interface CustomerSession {
  public_id: string;
  status: SessionStatus;
  source?: string;
  guest_count?: number;

  table?: {
    public_id: string;
    name: string;
    code: string;
  };

  outlet_table?: {
    public_id: string;
    name: string;
    code: string;
  };

  requested_at?: string | null;
  started_at?: string | null;
  request_expires_at?: string | null;
  payment_requested_at?: string | null;
  closed_at?: string | null;
  closure_reason?: string | null;
}

export interface SessionOptions {
  hotel: {
    public_id: string;
    name: string;
  };

  outlet: {
    public_id: string;
    name: string;
    status: string;
    operational_status: string;
  };

  permissions: Record<string, boolean>;

  configuration: {
    statuses: SessionStatus[];
    live_statuses: SessionStatus[];
    terminal_statuses: SessionStatus[];
    transitions: Record<string, SessionStatus[]>;
    require_staff_approval: boolean;
    allow_automatic_join: boolean;
    request_timeout_minutes: number;
  };
}

export interface SessionStatistics {
  total_sessions: number;
  pending_sessions: number;
  active_sessions: number;
  payment_pending_sessions: number;
  completed_sessions: number;
  cancelled_sessions: number;
  expired_sessions: number;
  occupied_tables: number;
}

export interface SessionParticipant {
  public_id: string;
  display_name: string | null;
  participant_type: string;
  status: string;
  joined_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
}

export interface SessionHistory {
  id: number;
  event: string;
  actor_type: string;
  previous_status: string | null;
  new_status: string | null;
  reason: string | null;
  created_at: string;
}

export interface LaravelPage<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}
