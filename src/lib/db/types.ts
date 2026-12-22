export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      admin_notifications: {
        Row: {
          created_at: string;
          event_type: string;
          id: number;
          profile_id: string;
          read_at: string | null;
          trainer_name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_type: string;
          id?: never;
          profile_id: string;
          read_at?: string | null;
          trainer_name: string;
        };
        Update: {
          created_at?: string;
          event_type?: string;
          id?: never;
          profile_id?: string;
          read_at?: string | null;
          trainer_name?: string;
        };
        Relationships: [];
      };
      amenities: {
        Row: {
          id: number;
          name: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          id?: never;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          description: string | null;
          id: number;
          name: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          id?: never;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          description?: string | null;
          id?: never;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      cities: {
        Row: {
          country_code: string;
          created_at: string;
          id: number;
          is_published: boolean;
          latitude: number | null;
          longitude: number | null;
          name: string;
          region: string | null;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          country_code: string;
          created_at?: string;
          id?: never;
          is_published?: boolean;
          latitude?: number | null;
          longitude?: number | null;
          name: string;
          region?: string | null;
          slug: string;
        };
        Update: {
          country_code?: string;
          created_at?: string;
          id?: never;
          is_published?: boolean;
          latitude?: number | null;
          longitude?: number | null;
          name?: string;
          region?: string | null;
          slug?: string;
        };
        Relationships: [];
      };
      equipment: {
        Row: {
          id: number;
          name: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          id?: never;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      modalities: {
        Row: {
          id: number;
          name: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          id?: never;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      pending_signups: {
        Row: {
          created_at: string;
          email: string;
          profile: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          profile: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          email?: string;
          profile?: NonNullable<Json>;
        };
        Relationships: [];
      };
      profile_amenities: {
        Row: {
          amenity_id: number;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          amenity_id: number;
          profile_id: string;
        };
        Update: {
          amenity_id?: number;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_amenities_amenity_id_fkey";
            columns: ["amenity_id"];
            isOneToOne: false;
            referencedRelation: "amenities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_amenities_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_categories: {
        Row: {
          category_id: number;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: number;
          profile_id: string;
        };
        Update: {
          category_id?: number;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_categories_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_categories_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_equipment: {
        Row: {
          equipment_id: number;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          equipment_id: number;
          profile_id: string;
        };
        Update: {
          equipment_id?: number;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_equipment_equipment_id_fkey";
            columns: ["equipment_id"];
            isOneToOne: false;
            referencedRelation: "equipment";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_equipment_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_events: {
        Row: {
          created_at: string;
          event_type: Database["public"]["Enums"]["profile_event_type"];
          id: number;
          ip_hash: string | null;
          profile_id: string;
          referrer: string | null;
          target: Database["public"]["Enums"]["profile_click_target"] | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_type: Database["public"]["Enums"]["profile_event_type"];
          id?: never;
          ip_hash?: string | null;
          profile_id: string;
          referrer?: string | null;
          target?: Database["public"]["Enums"]["profile_click_target"] | null;
        };
        Update: {
          created_at?: string;
          event_type?: Database["public"]["Enums"]["profile_event_type"];
          id?: never;
          ip_hash?: string | null;
          profile_id?: string;
          referrer?: string | null;
          target?: Database["public"]["Enums"]["profile_click_target"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "profile_events_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_invites: {
        Row: {
          avatar_path: string | null;
          claimed_at: string | null;
          claimed_by: string | null;
          created_at: string;
          email: string | null;
          expires_at: string;
          invited_by: string;
          photo_paths: string[];
          profile: NonNullable<Json>;
          tier: Database["public"]["Enums"]["profile_tier"];
          token: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          claimed_at?: string | null;
          claimed_by?: string | null;
          created_at?: string;
          email?: string | null;
          expires_at?: string;
          invited_by: string;
          photo_paths?: string[];
          profile?: NonNullable<Json>;
          tier?: Database["public"]["Enums"]["profile_tier"];
          token?: string;
        };
        Update: {
          avatar_path?: string | null;
          claimed_at?: string | null;
          claimed_by?: string | null;
          created_at?: string;
          email?: string | null;
          expires_at?: string;
          invited_by?: string;
          photo_paths?: string[];
          profile?: NonNullable<Json>;
          tier?: Database["public"]["Enums"]["profile_tier"];
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_invites_claimed_by_fkey";
            columns: ["claimed_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_invites_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_modalities: {
        Row: {
          modality_id: number;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          modality_id: number;
          profile_id: string;
        };
        Update: {
          modality_id?: number;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_modalities_modality_id_fkey";
            columns: ["modality_id"];
            isOneToOne: false;
            referencedRelation: "modalities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_modalities_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_photos: {
        Row: {
          created_at: string;
          id: number;
          path: string;
          profile_id: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          path: string;
          profile_id: string;
          sort_order?: number;
        };
        Update: {
          created_at?: string;
          id?: never;
          path?: string;
          profile_id?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "profile_photos_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_session_types: {
        Row: {
          profile_id: string;
          session_type_id: number;
        };
        ComputedFields: never;
        Insert: {
          profile_id: string;
          session_type_id: number;
        };
        Update: {
          profile_id?: string;
          session_type_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "profile_session_types_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_session_types_session_type_id_fkey";
            columns: ["session_type_id"];
            isOneToOne: false;
            referencedRelation: "session_types";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_specialties: {
        Row: {
          profile_id: string;
          specialty_id: number;
        };
        ComputedFields: never;
        Insert: {
          profile_id: string;
          specialty_id: number;
        };
        Update: {
          profile_id?: string;
          specialty_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "profile_specialties_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_specialties_specialty_id_fkey";
            columns: ["specialty_id"];
            isOneToOne: false;
            referencedRelation: "specialties";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          city_id: number | null;
          created_at: string;
          currency: string;
          custom_location: string | null;
          display_name: string;
          education: NonNullable<Json>;
          email_opt_out_at: string | null;
          facebook_url: string | null;
          headline: string | null;
          id: string;
          instagram_url: string | null;
          languages: string[];
          linkedin_url: string | null;
          moderation_note: string | null;
          phone: string | null;
          rate_max: number | null;
          rate_min: number | null;
          search: unknown;
          slug: string;
          status: Database["public"]["Enums"]["profile_status"];
          tier: Database["public"]["Enums"]["profile_tier"];
          tiktok_url: string | null;
          trial_session: boolean;
          updated_at: string;
          website_url: string | null;
          whatsapp: string | null;
          youtube_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          city_id?: number | null;
          created_at?: string;
          currency?: string;
          custom_location?: string | null;
          display_name: string;
          education?: NonNullable<Json>;
          email_opt_out_at?: string | null;
          facebook_url?: string | null;
          headline?: string | null;
          id: string;
          instagram_url?: string | null;
          languages?: string[];
          linkedin_url?: string | null;
          moderation_note?: string | null;
          phone?: string | null;
          rate_max?: number | null;
          rate_min?: number | null;
          search?: never;
          slug: string;
          status?: Database["public"]["Enums"]["profile_status"];
          tier?: Database["public"]["Enums"]["profile_tier"];
          tiktok_url?: string | null;
          trial_session?: boolean;
          updated_at?: string;
          website_url?: string | null;
          whatsapp?: string | null;
          youtube_url?: string | null;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          city_id?: number | null;
          created_at?: string;
          currency?: string;
          custom_location?: string | null;
          display_name?: string;
          education?: NonNullable<Json>;
          email_opt_out_at?: string | null;
          facebook_url?: string | null;
          headline?: string | null;
          id?: string;
          instagram_url?: string | null;
          languages?: string[];
          linkedin_url?: string | null;
          moderation_note?: string | null;
          phone?: string | null;
          rate_max?: number | null;
          rate_min?: number | null;
          search?: never;
          slug?: string;
          status?: Database["public"]["Enums"]["profile_status"];
          tier?: Database["public"]["Enums"]["profile_tier"];
          tiktok_url?: string | null;
          trial_session?: boolean;
          updated_at?: string;
          website_url?: string | null;
          whatsapp?: string | null;
          youtube_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
        ];
      };
      session_types: {
        Row: {
          id: number;
          name: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          id?: never;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      specialties: {
        Row: {
          id: number;
          name: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          id?: never;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      trainer_notifications: {
        Row: {
          created_at: string;
          event_type: string;
          id: number;
          profile_id: string;
          read_at: string | null;
          review_id: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_type: string;
          id?: never;
          profile_id: string;
          read_at?: string | null;
          review_id: number;
        };
        Update: {
          created_at?: string;
          event_type?: string;
          id?: never;
          profile_id?: string;
          read_at?: string | null;
          review_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "trainer_notifications_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "trainer_notifications_review_id_fkey";
            columns: ["review_id"];
            isOneToOne: false;
            referencedRelation: "trainer_reviews";
            referencedColumns: ["id"];
          },
        ];
      };
      trainer_reviews: {
        Row: {
          created_at: string;
          id: number;
          profile_id: string;
          rating: number;
          reviewer_hash: string;
          reviewer_name: string | null;
          testimonial_status: Database["public"]["Enums"]["testimonial_status"];
          testimonial_text: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          profile_id: string;
          rating: number;
          reviewer_hash: string;
          reviewer_name?: string | null;
          testimonial_status?: Database["public"]["Enums"]["testimonial_status"];
          testimonial_text?: string | null;
        };
        Update: {
          created_at?: string;
          id?: never;
          profile_id?: string;
          rating?: number;
          reviewer_hash?: string;
          reviewer_name?: string | null;
          testimonial_status?: Database["public"]["Enums"]["testimonial_status"];
          testimonial_text?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "trainer_reviews_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      trainer_rating_summary: {
        Row: {
          profile_id: string | null;
          rating_avg: number | null;
          rating_count: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "trainer_reviews_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      trainer_public_reviews: {
        Row: {
          created_at: string | null;
          id: number | null;
          profile_id: string | null;
          rating: number | null;
          reviewer_name: string | null;
          testimonial_text: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "trainer_reviews_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      get_profile_click_breakdown: {
        Args: { p_days?: number };
        Returns: {
          clicks: number;
          target: Database["public"]["Enums"]["profile_click_target"];
        }[];
      };
      get_profile_contact: {
        Args: { p_profile_id: string };
        Returns: {
          phone: string;
          whatsapp: string;
        }[];
      };
      get_profile_stats: {
        Args: { p_days?: number };
        Returns: {
          clicks: number;
          day: string;
          views: number;
        }[];
      };
      record_profile_event: {
        Args: {
          p_dedup_minutes?: number;
          p_event_type: Database["public"]["Enums"]["profile_event_type"];
          p_ip_hash?: string;
          p_profile_id: string;
          p_referrer?: string;
          p_target?: Database["public"]["Enums"]["profile_click_target"];
        };
        Returns: number;
      };
      search_profiles: {
        Args: {
          p_category?: string;
          p_city?: string;
          p_limit?: number;
          p_modality?: string;
          p_offset?: number;
          p_query?: string;
          p_rate_max?: number;
          p_rate_min?: number;
          p_session_type?: string;
          p_sort?: string;
          p_specialty?: string;
        };
        Returns: {
          id: string;
          total_count: number;
        }[];
      };
      set_testimonial_status: {
        Args: {
          p_review_id: number;
          p_status: Database["public"]["Enums"]["testimonial_status"];
        };
        Returns: boolean;
      };
      slugify: { Args: { value: string }; Returns: string };
      submit_trainer_review: {
        Args: {
          p_ip_hash?: string;
          p_name?: string;
          p_profile_id: string;
          p_rating: number;
          p_testimonial?: string;
        };
        Returns: string;
      };
    };
    Enums: {
      profile_click_target:
        | "instagram"
        | "tiktok"
        | "website"
        | "whatsapp"
        | "phone"
        | "facebook"
        | "youtube"
        | "linkedin";
      profile_event_type: "view" | "click";
      profile_status: "pending" | "active" | "suspended";
      profile_tier: "free" | "pro";
      testimonial_status: "none" | "pending" | "approved" | "rejected";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      profile_click_target: [
        "instagram",
        "tiktok",
        "website",
        "whatsapp",
        "phone",
        "facebook",
        "youtube",
        "linkedin",
      ],
      profile_event_type: ["view", "click"],
      profile_status: ["pending", "active", "suspended"],
      profile_tier: ["free", "pro"],
    },
  },
} as const;
