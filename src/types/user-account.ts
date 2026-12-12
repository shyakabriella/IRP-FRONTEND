export interface UserAccount {
  id: number;
  name: string;
  email: string;
  status: "active" | "suspended";
  is_platform_account: boolean;
  must_change_password: boolean;
  email_verified_at: string | null;
  last_login_at: string | null;
  created_at: string | null;
}

export interface UserAccountPage {
  data: UserAccount[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface UserAccountResponse {
  data: UserAccount;
  message?: string;
}
