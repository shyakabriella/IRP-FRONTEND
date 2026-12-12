export interface MenuRecord {
  public_id: string;
  name: string;
  code: string;
  description?: string | null;
  status: string;
  sort_order?: number;
  type?: string;
}

export interface MenuItem extends MenuRecord {
  item_type: string;
  price: string;
  availability_status: string;
  preparation_minutes?: number | null;
  is_featured?: boolean;
  is_vegetarian?: boolean;
  is_vegan?: boolean;
  contains_alcohol?: boolean;
  allergens?: string[];
  category?: MenuRecord | null;
  preparation_station?: MenuRecord | null;
  images?: MenuImage[];
}

export interface MenuImage {
  public_id: string;
  mime_type: string;
  alt_text?: string | null;
  is_primary: boolean;
  width: number;
  height: number;
  file_size: number;
}

export interface MenuOptions {
  currency: string;

  outlet: {
    public_id: string;
    name: string;
    status: string;
  };

  permissions: Record<string, boolean>;

  configuration: {
    menu_types: Record<string, string>;
    menu_statuses: string[];
    item_types: string[];
    statuses: string[];
    availability_statuses: string[];
    allergens: string[];
    maximum_preparation_minutes: number;
    maximum_images_per_item: number;
  };

  content: {
    languages: Record<string, string>;
    default_language: string;
    image_maximum_kilobytes: number;
    image_mime_types: string[];
  };
}

export interface MenuStatistics {
  total_menus: number;
  published_menus: number;
  draft_menus: number;
  total_categories: number;
  total_items: number;
  available_items: number;
  sold_out_items: number;
}

export interface MenuPage<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}
