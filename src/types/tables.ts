export interface TablePage<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
  };
}

export interface TableOutlet {
  public_id: string;
  name: string;
  code: string;
  type: string;
  status: string;
  operational_status: string;
}

export interface ServiceArea {
  public_id: string;
  name: string;
  code: string;
  status: string;
  type: string;
}

export interface TableConfiguration {
  statuses: string[];
  service_statuses: Record<string, string>;
  shapes: Record<string, string>;
  service_transitions: Record<string, string[]>;
  minimum_capacity: number;
  maximum_capacity: number;
  maximum_bulk_creation: number;
}

export interface TableOptions {
  hotel: {
    public_id: string;
    name: string;
  };
  outlet: {
    public_id: string;
    name: string;
    code: string;
    status: string;
    operational_status: string;
  };
  permissions: Record<string, boolean>;
  configuration: TableConfiguration;
  areas: TablePage<ServiceArea>;
}

export interface OutletTable {
  public_id: string;
  name?: string | null;
  code?: string | null;
  table_number?: string | number | null;
  capacity?: number | null;
  seating_capacity?: number | null;
  shape?: string | null;
  status: string;
  service_status?: string;
  [key: string]: unknown;
}

export interface TableStatistics {
  total: number;
  by_status: Record<string, number>;
  by_service_status?: Record<string, number>;
}

export type HistoryRecord = Record<string, unknown>;
