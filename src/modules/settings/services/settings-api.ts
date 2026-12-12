import {
  settingsCategories,
  type SettingsCategory,
  type SettingsCategoryKey,
  type SettingsValues,
} from "@/types/settings";

export class SettingsError extends Error {
  constructor(
    message: string,
    public fields: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

async function request(
  path: string,
  method = "GET",
  body?: object,
  signal?: AbortSignal,
) {
  const response = await fetch(`/api/settings/${path}`, {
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
    throw new SettingsError("Your session has expired.");
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new SettingsError(
      payload?.message ?? "Settings request failed.",
      payload?.errors ?? {},
    );
  }

  return payload;
}

export function readSettings(
  value: unknown,
): SettingsValues {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new SettingsError(
      "Unexpected settings data format.",
    );
  }

  return value as SettingsValues;
}

export async function loadCategories(
  hotel: string,
  signal?: AbortSignal,
): Promise<SettingsCategory[]> {
  const response = await request(
    `hotels/${hotel}/configuration/categories`,
    "GET",
    undefined,
    signal,
  );

  if (!Array.isArray(response?.data)) {
    throw new SettingsError(
      "Unexpected category response.",
    );
  }

  return response.data
    .filter(
      (row: SettingsCategory) =>
        row &&
        settingsCategories.includes(row.key) &&
        typeof row.can_update === "boolean",
    )
    .map((row: SettingsCategory) => ({
      key: row.key,
      name: row.name || row.key,
      can_update: row.can_update,
      settings_count: row.settings_count,
    }));
}

export async function loadSettings(
  hotel: string,
  category: SettingsCategoryKey,
  signal?: AbortSignal,
): Promise<SettingsValues> {
  const response = await request(
    `hotels/${hotel}/configuration/${category}`,
    "GET",
    undefined,
    signal,
  );

  return readSettings(response?.data);
}

export async function saveSettings(
  hotel: string,
  category: SettingsCategoryKey,
  settings: SettingsValues,
) {
  return request(
    `hotels/${hotel}/configuration/${category}`,
    "PATCH",
    { settings },
  );
}

export async function resetSettings(
  hotel: string,
  category: SettingsCategoryKey,
) {
  return request(
    `hotels/${hotel}/configuration/${category}/reset`,
    "POST",
  );
}
