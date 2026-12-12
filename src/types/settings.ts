export const settingsCategories = [
  "general",
  "restaurant",
  "kitchen",
  "bar",
  "notifications",
  "billing",
  "payments",
  "inventory",
  "hr",
  "payroll",
  "security",
  "branding",
] as const;

export type SettingsCategoryKey =
  (typeof settingsCategories)[number];

export type SettingValue =
  | string
  | number
  | boolean
  | null
  | SettingValue[]
  | { [key: string]: SettingValue };

export type SettingsValues = Record<string, SettingValue>;

export interface SettingsCategory {
  key: SettingsCategoryKey;
  name: string;
  can_update: boolean;
  settings_count?: number;
}

export interface SettingsResponse {
  success?: boolean;
  category?: string;
  message?: string;
  data: SettingsValues;
}

export interface CategoriesResponse {
  data: SettingsCategory[];
}
