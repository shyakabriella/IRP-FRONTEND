export interface Outlet {
  public_id: string;
  name: string;
  code: string;
  type: string;
  department_public_id?: string | null;
  description?: string | null;
  phone?: string | null;
  email?: string | null;
  seating_capacity?: number | null;
  status: "active" | "inactive";
  operational_status: string;
  dine_in_enabled: boolean;
  takeaway_enabled: boolean;
  delivery_enabled: boolean;
  qr_ordering_enabled: boolean;
  service_areas_count?: number;
  memberships_count?: number;
  preparation_stations_count?: number;
}

export interface OutletOptions {
  hotel: { public_id: string; name: string };
  permissions: Record<string, boolean>;
  types: Record<string, string>;
  area_types: Record<string, string>;
  station_types: Record<string, string>;
  assignment_types: string[];
  days: Record<string, string>;
  departments: {
    public_id: string;
    name: string;
    code: string;
  }[];
}

export interface Facility {
  public_id: string;
  name: string;
  code: string;
  type: string;
  description?: string | null;
  status: string;
  capacity?: number | null;
  sort_order?: number;
  department_id?: number | null;
  default_preparation_minutes?: number | null;
}

export interface ScheduleDay {
  day_of_week: number;
  is_closed: boolean;
  is_open_24_hours: boolean;
  opens_at: string | null;
  closes_at: string | null;
}

export interface Employee {
  user_id: number;
  name: string;
  email: string;
  assignment_type: string | null;
}

export interface Membership {
  user_id: number;
  assignment_type: string;
  status: string;
  user?: {
    id: number;
    name: string;
    email: string;
  };
}

export interface Page<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
  };
}
