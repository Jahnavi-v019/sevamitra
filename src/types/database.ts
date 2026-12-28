export type UserRole = "vendor" | "admin";
export type VendorType = "street_vendor" | "service_provider";
export type PreferredLanguage = "en" | "kn";
export type VendorVerificationStatus = "pending" | "approved" | "rejected";
export type VendorAvailabilityStatus =
  | "available"
  | "busy"
  | "offline"
  | "unavailable"
  | "home_visits"
  | "shop_only";
export type ServicePriceUnit =
  | "fixed"
  | "starting_from"
  | "per_hour"
  | "per_visit";
export type LearningResourceType = "pdf" | "video";
export type LearningTopic =
  | "registration_guide"
  | "document_checklist"
  | "portal_usage"
  | "government_schemes";
export type LearningLanguage = "en" | "kn" | "both";
export type AdminAuditAction = "approved" | "rejected" | "deleted";

export type UserRow = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  preferred_language: PreferredLanguage;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type CategoryRow = {
  id: string;
  slug: string;
  name_en: string;
  name_kn: string;
  description_en: string;
  description_kn: string;
  icon_name: string;
  category_group?: VendorType;
  subcategories: string[];
  search_keywords: string[];
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type VendorRow = {
  id: string;
  user_id: string;
  category_id: string;
  vendor_type?: VendorType;
  business_name: string;
  owner_name: string;
  bio_en: string;
  bio_kn: string;
  locality: string;
  address: string;
  city: string;
  phone: string;
  whatsapp_number: string | null;
  working_hours: string;
  availability_status: VendorAvailabilityStatus;
  photo_path: string | null;
  shop_photos: string[];
  google_maps_url: string;
  latitude: number | null;
  longitude: number | null;
  verification_proof_path: string | null;
  verification_status: VendorVerificationStatus;
  rejection_reason: string | null;
  admin_note: string;
  verified_by: string | null;
  verified_at: string | null;
  is_deleted: boolean;
  deleted_at: string | null;
  deleted_by: string | null;
  qr_slug: string;
  created_at: string;
  updated_at: string;
};

export type PublicVendorViewRow = {
  id: string;
  category_id: string;
  business_name: string;
  owner_name: string;
  bio_en: string;
  bio_kn: string;
  locality: string;
  address: string;
  city: string;
  phone: string;
  whatsapp_number: string | null;
  working_hours: string;
  availability_status: VendorAvailabilityStatus;
  photo_path: string | null;
  shop_photos?: string[];
  google_maps_url?: string;
  latitude?: number | null;
  longitude?: number | null;
  vendor_type?: VendorType;
  verification_status: VendorVerificationStatus;
  qr_slug: string;
  created_at: string;
};

export type VendorCategoryRow = {
  vendor_id: string;
  category_id: string;
  created_at: string;
};

export type ServiceRow = {
  id: string;
  vendor_id: string;
  category_id?: string | null;
  title_en: string;
  title_kn: string;
  description: string;
  price_min: number;
  price_max: number | null;
  price_unit: ServicePriceUnit;
  photo_path?: string | null;
  home_visit_available?: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ProductRow = {
  id: string;
  vendor_id: string;
  category_id: string | null;
  title_en: string;
  title_kn: string;
  description: string;
  price: number;
  photo_path: string | null;
  is_available: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type AdminVendorAuditRow = {
  id: string;
  vendor_id: string | null;
  user_id: string | null;
  action: AdminAuditAction;
  business_name: string;
  owner_name: string;
  note: string;
  snapshot: Record<string, unknown>;
  acted_by: string | null;
  created_at: string;
};

export type LearningResourceRow = {
  id: string;
  resource_type: LearningResourceType;
  topic: LearningTopic;
  language: LearningLanguage;
  title_en: string;
  title_kn: string;
  description_en: string;
  description_kn: string;
  resource_url: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      users: {
        Row: UserRow;
        Insert: {
          id: string;
          email: string;
          full_name: string;
          phone?: string | null;
          role?: UserRole;
          preferred_language?: PreferredLanguage;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string;
          phone?: string | null;
          role?: UserRole;
          preferred_language?: PreferredLanguage;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: CategoryRow;
        Insert: {
          id?: string;
          slug: string;
          name_en: string;
          name_kn: string;
          description_en?: string;
          description_kn?: string;
          icon_name?: string;
          category_group?: VendorType;
          subcategories?: string[];
          search_keywords?: string[];
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          name_en?: string;
          name_kn?: string;
          description_en?: string;
          description_kn?: string;
          icon_name?: string;
          category_group?: VendorType;
          subcategories?: string[];
          search_keywords?: string[];
          sort_order?: number;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      vendors: {
        Row: VendorRow;
        Insert: {
          id?: string;
          user_id: string;
          category_id: string;
          vendor_type?: VendorType;
          business_name: string;
          owner_name: string;
          bio_en?: string;
          bio_kn?: string;
          locality: string;
          address?: string;
          city?: string;
          phone: string;
          whatsapp_number?: string | null;
          working_hours?: string;
          availability_status?: VendorAvailabilityStatus;
          photo_path?: string | null;
          shop_photos?: string[];
          google_maps_url?: string;
          latitude?: number | null;
          longitude?: number | null;
          verification_proof_path?: string | null;
          verification_status?: VendorVerificationStatus;
          rejection_reason?: string | null;
          admin_note?: string;
          verified_by?: string | null;
          verified_at?: string | null;
          is_deleted?: boolean;
          deleted_at?: string | null;
          deleted_by?: string | null;
          qr_slug: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          vendor_type?: VendorType;
          business_name?: string;
          owner_name?: string;
          bio_en?: string;
          bio_kn?: string;
          locality?: string;
          address?: string;
          city?: string;
          phone?: string;
          whatsapp_number?: string | null;
          working_hours?: string;
          availability_status?: VendorAvailabilityStatus;
          photo_path?: string | null;
          shop_photos?: string[];
          google_maps_url?: string;
          latitude?: number | null;
          longitude?: number | null;
          verification_proof_path?: string | null;
          verification_status?: VendorVerificationStatus;
          rejection_reason?: string | null;
          admin_note?: string;
          verified_by?: string | null;
          verified_at?: string | null;
          is_deleted?: boolean;
          deleted_at?: string | null;
          deleted_by?: string | null;
          qr_slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vendors_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendors_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      vendor_categories: {
        Row: VendorCategoryRow;
        Insert: {
          vendor_id: string;
          category_id: string;
          created_at?: string;
        };
        Update: {
          vendor_id?: string;
          category_id?: string;
        };
        Relationships: [];
      };
      services: {
        Row: ServiceRow;
        Insert: {
          id?: string;
          vendor_id: string;
          category_id?: string | null;
          title_en: string;
          title_kn?: string;
          description?: string;
          price_min: number;
          price_max?: number | null;
          price_unit?: ServicePriceUnit;
          photo_path?: string | null;
          home_visit_available?: boolean;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string | null;
          title_en?: string;
          title_kn?: string;
          description?: string;
          price_min?: number;
          price_max?: number | null;
          price_unit?: ServicePriceUnit;
          photo_path?: string | null;
          home_visit_available?: boolean;
          is_active?: boolean;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "services_vendor_id_fkey";
            columns: ["vendor_id"];
            isOneToOne: false;
            referencedRelation: "vendors";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: ProductRow;
        Insert: {
          id?: string;
          vendor_id: string;
          category_id?: string | null;
          title_en: string;
          title_kn?: string;
          description?: string;
          price: number;
          photo_path?: string | null;
          is_available?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string | null;
          title_en?: string;
          title_kn?: string;
          description?: string;
          price?: number;
          photo_path?: string | null;
          is_available?: boolean;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_vendor_id_fkey";
            columns: ["vendor_id"];
            isOneToOne: false;
            referencedRelation: "vendors";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_vendor_audit: {
        Row: AdminVendorAuditRow;
        Insert: {
          id?: string;
          vendor_id?: string | null;
          user_id?: string | null;
          action: AdminAuditAction;
          business_name?: string;
          owner_name?: string;
          note?: string;
          snapshot?: Record<string, unknown>;
          acted_by?: string | null;
          created_at?: string;
        };
        Update: {
          note?: string;
        };
        Relationships: [];
      };
      learning_resources: {
        Row: LearningResourceRow;
        Insert: {
          id?: string;
          resource_type: LearningResourceType;
          topic: LearningTopic;
          language: LearningLanguage;
          title_en: string;
          title_kn: string;
          description_en?: string;
          description_kn?: string;
          resource_url: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          resource_type?: LearningResourceType;
          topic?: LearningTopic;
          language?: LearningLanguage;
          title_en?: string;
          title_kn?: string;
          description_en?: string;
          description_kn?: string;
          resource_url?: string;
          is_active?: boolean;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      public_vendors: {
        Row: PublicVendorViewRow;
        Relationships: [];
      };
    };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
