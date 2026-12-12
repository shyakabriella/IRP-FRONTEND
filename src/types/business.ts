export interface PendingBusiness {
  public_id: string;
  display_name: string;
  onboarding_status: string;
  onboarding_step: number;
}

export interface WorkspaceBusiness {
  id: string | null;
  organization_id: string;
  name: string;
  business_type: string | null;
  business_reference: string | null;
  onboarding_status: string;
  has_logo: boolean;
  primary_color: string;
  enabled_modules: string[] | null;
  locations_count: number;
}

export interface BusinessWorkspace {
  type: "platform" | "business" | "restricted";
  requires_password_change: boolean;
  requires_onboarding: boolean;
  pending_businesses: PendingBusiness[];
  businesses: WorkspaceBusiness[];
  next_action: string;
}

export interface BusinessRecord {
  public_id: string;
  business_reference: string;
  display_name: string;
  business_type: string;
  structure: string;
  onboarding_status: string;
  created_at: string;
}

export interface PlatformStatistics {
  total_businesses: number;
  active_businesses: number;
  suspended_businesses: number;
  pending_onboarding: number;
  completed_onboarding: number;
  total_locations: number;
  total_users: number;
}

export const businessTypes = [
  ["hotel", "Hotel"],
  ["restaurant", "Restaurant"],
  ["bar", "Bar"],
  ["lounge", "Lounge"],
  ["cafe", "Coffee Shop"],
  ["resort", "Resort"],
  ["guest_house", "Guest House"],
  ["bakery", "Bakery"],
  ["fast_food", "Fast Food"],
  ["catering", "Catering"],
  ["takeaway", "Takeaway"],
  ["other", "Other"],
] as const;

export interface BusinessRegistration {
  name: string;
  business_type: string;
  structure: string;
  location_name: string;
  legal_name: string;
  email: string;
  phone: string;
  address: string;
  country: string;
  currency: string;
  timezone: string;
  owner_name: string;
  owner_email: string;
}

export interface RegistrationResult {
  business: {
    id: string;
    name: string;
    reference: string;
  };
  location: {
    id: string;
    name: string;
  };
  owner: {
    name: string;
    email: string;
  };
  invitation_status: string;
  temporary_password?: string;
}

export interface BusinessProfile {
  public_id: string;
  business_reference: string;
  display_name: string;
  business_type: string;
  structure: string;
  legal_name: string | null;
  registration_number: string | null;
  tax_number: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  description: string | null;
  address: string | null;
  country: string;
  timezone: string;
  currency: string;
  language: string;
  primary_color: string;
  secondary_color: string | null;
  onboarding_status: string;
  onboarding_step: number;
  onboarding_completed_at: string | null;
  has_logo: boolean;
  has_cover: boolean;
}

export interface BusinessDashboardData {
  business: BusinessProfile;
  statistics: {
    locations: number;
    employees: number;
    outlets: number;
    tables: number;
  };
}
