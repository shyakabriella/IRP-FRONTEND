export interface QrPage<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
  };
}

export interface QrOutlet {
  public_id: string;
  name: string;
  code: string;
  type: string;
  status: string;
  operational_status: string;
  qr_ordering_enabled: boolean;
  dine_in_enabled: boolean;
}

export interface QrRecord {
  public_id: string;
  version: number;
  status: "active" | "revoked";
  is_active: boolean;
  generated_at: string | null;
  revoked_at: string | null;
}

export interface QrTable {
  public_id: string;
  name: string;
  code: string;
  capacity: number;
  shape: string;
  status: string;
  service_status: string;
  qr_ordering_enabled: boolean;
  generation_enabled: boolean;

  service_area: {
    public_id: string;
    name: string;
    code: string;
  } | null;

  qr_code: QrRecord | null;
}

export interface QrOptions {
  hotel: {
    public_id: string;
    name: string;
    status: string;
  };

  outlet: QrOutlet;

  permissions: Record<string, boolean>;

  maximum_bulk_generation: number;

  supported_download_format: string;
}

export interface QrStatistics {
  total_tables: number;
  generated_qr_codes: number;
  active_qr_codes: number;
  revoked_qr_codes: number;
  without_qr_codes: number;
  generation_enabled_tables: number;
}

export interface QrHistory {
  id: number;
  action: string;
  version: number;
  reason: string | null;
  created_at: string;
  performed_by?: { name: string } | number | null;
}

export interface QrHistoryPage {
  data: {
    data: QrHistory[];
    current_page: number;
    last_page: number;
    total: number;
  };
}
