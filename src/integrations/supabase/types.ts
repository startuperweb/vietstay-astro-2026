export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      bookings: {
        Row: {
          created_at: string
          end_date: string
          id: string
          notes: string | null
          property_id: string
          start_date: string
          status: string
          total_amount_usd: number
          total_amount_vnd: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          notes?: string | null
          property_id: string
          start_date: string
          status?: string
          total_amount_usd: number
          total_amount_vnd: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          notes?: string | null
          property_id?: string
          start_date?: string
          status?: string
          total_amount_usd?: number
          total_amount_vnd?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      inquiries: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          length_of_stay: string | null
          message: string | null
          move_in_date: string | null
          phone_number: string | null
          property_id: string
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id?: string
          length_of_stay?: string | null
          message?: string | null
          move_in_date?: string | null
          phone_number?: string | null
          property_id: string
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          length_of_stay?: string | null
          message?: string | null
          move_in_date?: string | null
          phone_number?: string | null
          property_id?: string
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inquiries_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      inquiry_events: {
        Row: {
          id: string
          inquiry_id: string
          actor_id: string | null
          event_type: string
          old_value: string | null
          new_value: string | null
          notes: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          inquiry_id: string
          actor_id?: string | null
          event_type: string
          old_value?: string | null
          new_value?: string | null
          notes?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          inquiry_id?: string
          actor_id?: string | null
          event_type?: string
          old_value?: string | null
          new_value?: string | null
          notes?: Json | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inquiry_events_inquiry_id_fkey"
            columns: ["inquiry_id"]
            isOneToOne: false
            referencedRelation: "inquiries"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          is_read: boolean
          property_id: string
          receiver_id: string
          sender_id: string
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_read?: boolean
          property_id: string
          receiver_id: string
          sender_id: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_read?: boolean
          property_id?: string
          receiver_id?: string
          sender_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_requests: {
        Row: {
          amount_usd: number
          amount_vnd: number
          created_at: string
          description: string
          id: string
          inquiry_id: string | null
          payment_method: string | null
          receipt_url: string | null
          status: string
          stripe_session_id: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          amount_usd?: number
          amount_vnd?: number
          created_at?: string
          description: string
          id?: string
          inquiry_id?: string | null
          payment_method?: string | null
          receipt_url?: string | null
          status?: string
          stripe_session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount_usd?: number
          amount_vnd?: number
          created_at?: string
          description?: string
          id?: string
          inquiry_id?: string | null
          payment_method?: string | null
          receipt_url?: string | null
          status?: string
          stripe_session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_requests_inquiry_id_fkey"
            columns: ["inquiry_id"]
            isOneToOne: false
            referencedRelation: "inquiries"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          phone_number: string | null
          preferred_language: string | null
          role: Database["public"]["Enums"]["user_role"] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone_number?: string | null
          preferred_language?: string | null
          role?: Database["public"]["Enums"]["user_role"] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone_number?: string | null
          preferred_language?: string | null
          role?: Database["public"]["Enums"]["user_role"] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      properties: {
        Row: {
          address: string
          area: Database["public"]["Enums"]["area_type"] | null
          available_from: string | null
          bathrooms: number
          bedrooms: number
          city: Database["public"]["Enums"]["city_type"]
          created_at: string
          deposit_usd: number | null
          deposit_vnd: number | null
          description: string | null
          description_i18n: Json | null
          floor_number: number | null
          has_air_conditioning: boolean | null
          has_balcony: boolean | null
          has_elevator: boolean | null
          has_gym: boolean | null
          has_kitchen: boolean | null
          has_moped_parking: boolean | null
          has_parking: boolean | null
          has_pool: boolean | null
          has_tv: boolean | null
          has_washing_machine: boolean | null
          id: string
          is_airy: boolean | null
          is_archived: boolean | null
          is_beachfront: boolean | null
          is_bright: boolean | null
          is_featured: boolean | null
          is_furnished: boolean | null
          is_pet_friendly: boolean | null
          is_riverfront: boolean | null
          is_serviced: boolean | null
          latitude: number | null
          lease_end_date: string | null
          longitude: number | null
          max_tenants: number | null
          meta_description: string | null
          meta_title: string | null
          min_rental_period: number | null
          monthly_rent_usd: number | null
          monthly_rent_vnd: number
          notes_private: string | null
          size_sqm: number | null
          status: Database["public"]["Enums"]["property_status"] | null
          title: string
          title_i18n: Json | null
          updated_at: string
          url_slug: string | null
          video_url: string | null
          view_count: number | null
          views_count: number | null
          ward: string | null
          wifi_speed: Database["public"]["Enums"]["wifi_speed"] | null
          workspace_type: Database["public"]["Enums"]["workspace_type"] | null
        }
        Insert: {
          address: string
          area?: Database["public"]["Enums"]["area_type"] | null
          available_from?: string | null
          bathrooms?: number
          bedrooms?: number
          city: Database["public"]["Enums"]["city_type"]
          created_at?: string
          deposit_usd?: number | null
          deposit_vnd?: number | null
          description?: string | null
          description_i18n?: Json | null
          floor_number?: number | null
          has_air_conditioning?: boolean | null
          has_balcony?: boolean | null
          has_elevator?: boolean | null
          has_gym?: boolean | null
          has_kitchen?: boolean | null
          has_moped_parking?: boolean | null
          has_parking?: boolean | null
          has_pool?: boolean | null
          has_tv?: boolean | null
          has_washing_machine?: boolean | null
          id?: string
          is_airy?: boolean | null
          is_archived?: boolean | null
          is_beachfront?: boolean | null
          is_bright?: boolean | null
          is_featured?: boolean | null
          is_furnished?: boolean | null
          is_pet_friendly?: boolean | null
          is_riverfront?: boolean | null
          is_serviced?: boolean | null
          latitude?: number | null
          lease_end_date?: string | null
          longitude?: number | null
          max_tenants?: number | null
          meta_description?: string | null
          meta_title?: string | null
          min_rental_period?: number | null
          monthly_rent_usd?: number | null
          monthly_rent_vnd: number
          notes_private?: string | null
          size_sqm?: number | null
          status?: Database["public"]["Enums"]["property_status"] | null
          title: string
          title_i18n?: Json | null
          updated_at?: string
          url_slug?: string | null
          video_url?: string | null
          view_count?: number | null
          views_count?: number | null
          ward?: string | null
          wifi_speed?: Database["public"]["Enums"]["wifi_speed"] | null
          workspace_type?: Database["public"]["Enums"]["workspace_type"] | null
        }
        Update: {
          address?: string
          area?: Database["public"]["Enums"]["area_type"] | null
          available_from?: string | null
          bathrooms?: number
          bedrooms?: number
          city?: Database["public"]["Enums"]["city_type"]
          created_at?: string
          deposit_usd?: number | null
          deposit_vnd?: number | null
          description?: string | null
          description_i18n?: Json | null
          floor_number?: number | null
          has_air_conditioning?: boolean | null
          has_balcony?: boolean | null
          has_elevator?: boolean | null
          has_gym?: boolean | null
          has_kitchen?: boolean | null
          has_moped_parking?: boolean | null
          has_parking?: boolean | null
          has_pool?: boolean | null
          has_tv?: boolean | null
          has_washing_machine?: boolean | null
          id?: string
          is_airy?: boolean | null
          is_archived?: boolean | null
          is_beachfront?: boolean | null
          is_bright?: boolean | null
          is_featured?: boolean | null
          is_furnished?: boolean | null
          is_pet_friendly?: boolean | null
          is_riverfront?: boolean | null
          is_serviced?: boolean | null
          latitude?: number | null
          lease_end_date?: string | null
          longitude?: number | null
          max_tenants?: number | null
          meta_description?: string | null
          meta_title?: string | null
          min_rental_period?: number | null
          monthly_rent_usd?: number | null
          monthly_rent_vnd?: number
          notes_private?: string | null
          size_sqm?: number | null
          status?: Database["public"]["Enums"]["property_status"] | null
          title?: string
          title_i18n?: Json | null
          updated_at?: string
          url_slug?: string | null
          video_url?: string | null
          view_count?: number | null
          views_count?: number | null
          ward?: string | null
          wifi_speed?: Database["public"]["Enums"]["wifi_speed"] | null
          workspace_type?: Database["public"]["Enums"]["workspace_type"] | null
        }
        Relationships: []
      }
      property_images: {
        Row: {
          alt_text: string | null
          caption: string | null
          created_at: string
          id: string
          image_url: string
          meta_description: string | null
          meta_title: string | null
          property_id: string
          seo_filename: string | null
          sort_order: number | null
        }
        Insert: {
          alt_text?: string | null
          caption?: string | null
          created_at?: string
          id?: string
          image_url: string
          meta_description?: string | null
          meta_title?: string | null
          property_id: string
          seo_filename?: string | null
          sort_order?: number | null
        }
        Update: {
          alt_text?: string | null
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string
          meta_description?: string | null
          meta_title?: string | null
          property_id?: string
          seo_filename?: string | null
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "property_images_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          booking_id: string | null
          comment: string | null
          created_at: string
          id: string
          property_id: string
          rating: number
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          booking_id?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          property_id: string
          rating: number
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          booking_id?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          property_id?: string
          rating?: number
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_searches: {
        Row: {
          created_at: string
          id: string
          name: string
          search_criteria: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          search_criteria: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          search_criteria?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      seo_knowledge: {
        Row: {
          additional_facts: string | null
          brand_voice: string | null
          created_at: string | null
          id: string
          keywords: string[] | null
          target_audience: string | null
          updated_at: string | null
        }
        Insert: {
          additional_facts?: string | null
          brand_voice?: string | null
          created_at?: string | null
          id?: string
          keywords?: string[] | null
          target_audience?: string | null
          updated_at?: string | null
        }
        Update: {
          additional_facts?: string | null
          brand_voice?: string | null
          created_at?: string | null
          id?: string
          keywords?: string[] | null
          target_audience?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_favorites: {
        Row: {
          created_at: string
          id: string
          property_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          property_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          property_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_favorites_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      wards_reference: {
        Row: {
          city: Database["public"]["Enums"]["city_type"]
          created_at: string | null
          id: string
          search_keywords: string[]
          ward_name: string
        }
        Insert: {
          city: Database["public"]["Enums"]["city_type"]
          created_at?: string | null
          id?: string
          search_keywords: string[]
          ward_name: string
        }
        Update: {
          city?: Database["public"]["Enums"]["city_type"]
          created_at?: string | null
          id?: string
          search_keywords?: string[]
          ward_name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_public_profile_info: {
        Args: { profile_user_id: string }
        Returns: {
          full_name: string
          user_id: string
        }[]
      }
      increment_view_count: {
        Args: { property_id: string }
        Returns: undefined
      }
      search_properties: {
        Args: {
          p_amenities?: string[]
          p_area?: string
          p_check_in?: string
          p_city?: string
          p_guests?: number
          p_has_moped_parking?: boolean
          p_is_beachfront?: boolean
          p_is_riverfront?: boolean
          p_max_price?: number
          p_max_tenants?: number
          p_min_bathrooms?: number
          p_min_bedrooms?: number
          p_min_price?: number
          p_min_rental_period?: number
          p_query?: string
          p_ward?: string
          p_wifi_speed?: string
          p_workspace_type?: string
        }
        Returns: {
          address: string
          area: string
          available_from: string
          bathrooms: number
          bedrooms: number
          city: string
          created_at: string
          deposit_vnd: number
          description: string
          floor_number: number
          has_air_conditioning: boolean
          has_balcony: boolean
          has_elevator: boolean
          has_gym: boolean
          has_kitchen: boolean
          has_moped_parking: boolean
          has_parking: boolean
          has_pool: boolean
          has_tv: boolean
          has_washing_machine: boolean
          id: string
          is_airy: boolean
          is_beachfront: boolean
          is_bright: boolean
          is_featured: boolean
          is_furnished: boolean
          is_pet_friendly: boolean
          is_riverfront: boolean
          is_serviced: boolean
          latitude: number
          longitude: number
          max_tenants: number
          min_rental_period: number
          monthly_rent_vnd: number
          property_images: Json
          size_sqm: number
          status: string
          title: string
          ward: string
          wifi_speed: string
          workspace_type: string
        }[]
      }
      search_properties_v2: {
        Args: {
          p_amenities?: string[]
          p_area?: string
          p_check_in?: string
          p_city?: string
          p_guests?: number
          p_has_moped_parking?: boolean
          p_is_beachfront?: boolean
          p_is_riverfront?: boolean
          p_max_price?: number
          p_max_tenants?: number
          p_min_bathrooms?: number
          p_min_bedrooms?: number
          p_min_price?: number
          p_min_rental_period?: number
          p_query?: string
          p_ward?: string
          p_wifi_speed?: string
          p_workspace_type?: string
        }
        Returns: {
          address: string
          area: string
          available_from: string
          bathrooms: number
          bedrooms: number
          city: string
          created_at: string
          deposit_vnd: number
          description: string
          description_i18n: Json
          floor_number: number
          has_air_conditioning: boolean
          has_balcony: boolean
          has_elevator: boolean
          has_gym: boolean
          has_kitchen: boolean
          has_moped_parking: boolean
          has_parking: boolean
          has_pool: boolean
          has_tv: boolean
          has_washing_machine: boolean
          id: string
          is_airy: boolean
          is_archived: boolean
          is_beachfront: boolean
          is_bright: boolean
          is_featured: boolean
          is_furnished: boolean
          is_pet_friendly: boolean
          is_riverfront: boolean
          is_serviced: boolean
          latitude: number
          longitude: number
          max_tenants: number
          meta_description: string
          meta_title: string
          min_rental_period: number
          monthly_rent_vnd: number
          property_images: Json
          size_sqm: number
          status: string
          title: string
          title_i18n: Json
          url_slug: string
          ward: string
          wifi_speed: string
          workspace_type: string
        }[]
      }
    }
    Enums: {
      area_type: "Beach Side" | "City Side" | "Country Side"
      city_type: "Da Nang" | "Hanoi" | "Ho Chi Minh City" | "Hoi An"
      property_status: "available" | "pending" | "rented" | "available_from" | "reserved"
      user_role: "tenant" | "admin"
      wifi_speed: "normal" | "fast" | "fiber"
      wifi_speed_type: "normal" | "fast" | "fiber"
      workspace_type: "none" | "simple_desk" | "ergonomic_setup"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      area_type: ["Beach Side", "City Side", "Country Side"],
      city_type: ["Da Nang", "Hanoi", "Ho Chi Minh City", "Hoi An"],
      property_status: ["available", "pending", "rented", "available_from", "reserved"],
      user_role: ["tenant", "admin"],
      wifi_speed: ["normal", "fast", "fiber"],
      wifi_speed_type: ["normal", "fast", "fiber"],
      workspace_type: ["none", "simple_desk", "ergonomic_setup"],
    },
  },
} as const
