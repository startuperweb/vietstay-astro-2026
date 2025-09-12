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
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          phone_number: string | null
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
          floor_number: number | null
          has_air_conditioning: boolean | null
          has_balcony: boolean | null
          has_elevator: boolean | null
          has_gym: boolean | null
          has_kitchen: boolean | null
          has_parking: boolean | null
          has_pool: boolean | null
          has_tv: boolean | null
          has_washing_machine: boolean | null
          id: string
          is_airy: boolean | null
          is_bright: boolean | null
          is_featured: boolean | null
          is_furnished: boolean | null
          is_pet_friendly: boolean | null
          is_serviced: boolean | null
          latitude: number | null
          longitude: number | null
          max_tenants: number | null
          monthly_rent_usd: number
          monthly_rent_vnd: number
          notes_private: string | null
          size_sqm: number | null
          status: Database["public"]["Enums"]["property_status"] | null
          title: string
          updated_at: string
          view_count: number | null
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
          floor_number?: number | null
          has_air_conditioning?: boolean | null
          has_balcony?: boolean | null
          has_elevator?: boolean | null
          has_gym?: boolean | null
          has_kitchen?: boolean | null
          has_parking?: boolean | null
          has_pool?: boolean | null
          has_tv?: boolean | null
          has_washing_machine?: boolean | null
          id?: string
          is_airy?: boolean | null
          is_bright?: boolean | null
          is_featured?: boolean | null
          is_furnished?: boolean | null
          is_pet_friendly?: boolean | null
          is_serviced?: boolean | null
          latitude?: number | null
          longitude?: number | null
          max_tenants?: number | null
          monthly_rent_usd: number
          monthly_rent_vnd: number
          notes_private?: string | null
          size_sqm?: number | null
          status?: Database["public"]["Enums"]["property_status"] | null
          title: string
          updated_at?: string
          view_count?: number | null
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
          floor_number?: number | null
          has_air_conditioning?: boolean | null
          has_balcony?: boolean | null
          has_elevator?: boolean | null
          has_gym?: boolean | null
          has_kitchen?: boolean | null
          has_parking?: boolean | null
          has_pool?: boolean | null
          has_tv?: boolean | null
          has_washing_machine?: boolean | null
          id?: string
          is_airy?: boolean | null
          is_bright?: boolean | null
          is_featured?: boolean | null
          is_furnished?: boolean | null
          is_pet_friendly?: boolean | null
          is_serviced?: boolean | null
          latitude?: number | null
          longitude?: number | null
          max_tenants?: number | null
          monthly_rent_usd?: number
          monthly_rent_vnd?: number
          notes_private?: string | null
          size_sqm?: number | null
          status?: Database["public"]["Enums"]["property_status"] | null
          title?: string
          updated_at?: string
          view_count?: number | null
          wifi_speed?: Database["public"]["Enums"]["wifi_speed"] | null
          workspace_type?: Database["public"]["Enums"]["workspace_type"] | null
        }
        Relationships: []
      }
      property_images: {
        Row: {
          alt_text: string | null
          created_at: string
          id: string
          image_url: string
          property_id: string
          sort_order: number | null
        }
        Insert: {
          alt_text?: string | null
          created_at?: string
          id?: string
          image_url: string
          property_id: string
          sort_order?: number | null
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          id?: string
          image_url?: string
          property_id?: string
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      binary_quantize: {
        Args: { "": string } | { "": unknown }
        Returns: unknown
      }
      get_public_profile_info: {
        Args: { profile_user_id: string }
        Returns: {
          full_name: string
          user_id: string
        }[]
      }
      halfvec_avg: {
        Args: { "": number[] }
        Returns: unknown
      }
      halfvec_out: {
        Args: { "": unknown }
        Returns: unknown
      }
      halfvec_send: {
        Args: { "": unknown }
        Returns: string
      }
      halfvec_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
      }
      hnsw_bit_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnsw_halfvec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnsw_sparsevec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      hnswhandler: {
        Args: { "": unknown }
        Returns: unknown
      }
      ivfflat_bit_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      ivfflat_halfvec_support: {
        Args: { "": unknown }
        Returns: unknown
      }
      ivfflathandler: {
        Args: { "": unknown }
        Returns: unknown
      }
      l2_norm: {
        Args: { "": unknown } | { "": unknown }
        Returns: number
      }
      l2_normalize: {
        Args: { "": string } | { "": unknown } | { "": unknown }
        Returns: unknown
      }
      search_properties_new: {
        Args: { filters: Json }
        Returns: {
          address: string
          area: Database["public"]["Enums"]["area_type"]
          available_from: string
          bathrooms: number
          bedrooms: number
          city: Database["public"]["Enums"]["city_type"]
          created_at: string
          description: string
          id: string
          is_featured: boolean
          monthly_rent_vnd: number
          property_images: Json
          size_sqm: number
          status: Database["public"]["Enums"]["property_status"]
          title: string
        }[]
      }
      sparsevec_out: {
        Args: { "": unknown }
        Returns: unknown
      }
      sparsevec_send: {
        Args: { "": unknown }
        Returns: string
      }
      sparsevec_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
      }
      vector_avg: {
        Args: { "": number[] }
        Returns: string
      }
      vector_dims: {
        Args: { "": string } | { "": unknown }
        Returns: number
      }
      vector_norm: {
        Args: { "": string }
        Returns: number
      }
      vector_out: {
        Args: { "": string }
        Returns: unknown
      }
      vector_send: {
        Args: { "": string }
        Returns: string
      }
      vector_typmod_in: {
        Args: { "": unknown[] }
        Returns: number
      }
    }
    Enums: {
      area_type:
        | "An Hải"
        | "An Khê"
        | "Cẩm Lệ"
        | "Hải Châu"
        | "Hải Vân"
        | "Hòa Cường"
        | "Hòa Khánh"
        | "Hòa Minh"
        | "Hòa Quý"
        | "Hòa Thuận Đông"
        | "Hòa Thuận Tây"
        | "Hòa Xuân"
        | "Khuê Trung"
        | "Liên Chiểu"
        | "Nam Dương"
        | "Ngũ Hành Sơn"
        | "Nại Hiên Đông"
        | "Phước Mỹ"
        | "Sơn Trà"
        | "Thạc Gián"
        | "Thạch Thang"
        | "Thanh Khê"
        | "Vĩnh Trung"
        | "Hội An"
        | "Thanh Châu"
        | "Thanh Hà"
        | "An Hai (An Hai Bac)"
        | "An Hai (An Hai Nam)"
        | "An Hai (Phuoc My)"
        | "An Khe (An Khe)"
        | "An Khe (Hoa An)"
        | "An Khe (Hoa Phat)"
        | "Cam Le"
        | "Hai Chau (Hai Chau)"
        | "Hai Chau (Phuoc Ninh)"
        | "Hai Chau (Thach Thang)"
        | "Hai Chau (Thanh Binh)"
        | "Hai Chau (Thuan Phuoc)"
        | "Hai Van (Hoa Bac)"
        | "Hai Van (Hoa Hiep Bac)"
        | "Hai Van (Hoa Hiep Nam)"
        | "Hoa Cuong (Binh Thuan)"
        | "Hoa Cuong (Hoa Cuong Bac)"
        | "Hoa Cuong (Hoa Cuong Nam)"
        | "Hoa Cuong (Hoa Thuan Tay)"
        | "Hoa Khanh"
        | "Hoa Minh"
        | "Hoa Quy"
        | "Hoa Thuan Dong"
        | "Hoa Thuan Tay)"
        | "Hoa Xuan"
        | "Khue Trung"
        | "Lien Chieu"
        | "Nam Duong"
        | "Nai Hien Dong"
        | "Ngu Hanh Son (Hoa Hai)"
        | "Ngu Hanh Son (Khue My)"
        | "Ngu Hanh Son (My An)"
        | "Phuoc My"
        | "Son Tra (Man Thai)"
        | "Son Tra (Nai Hien Dong)"
        | "Son Tra (Tho Quang)"
        | "Thac Gian"
        | "Thach Thang"
        | "Thanh Khe (Chinh Gian)"
        | "Thanh Khe (Thac Gian)"
        | "Thanh Khe (Thanh Khe Dong)"
        | "Thanh Khe (Thanh Khe Tay)"
        | "Thanh Khe (Xuan Ha)"
        | "Vinh Trung"
        | "Hoi An (Minh An)"
        | "Hoi An (Son Phong)"
        | "Hoi An (Cam Pho)"
        | "Hoi An (Cam Nam)"
        | "Hoi An (Cam Kim)"
        | "Thanh Chau (Cam Chau)"
        | "Thanh Chau (Cua Dai)"
        | "Thanh Chau (Cam Thanh)"
        | "Thanh Ha (Cam Ha)"
        | "Thanh Ha (Thanh Ha)"
        | "Thanh Ha (Tan An)"
        | "Thanh Ha (Cam An)"
        | "Tan Hiep (Cu Lao Cham island)"
      city_type: "Da Nang" | "Hanoi" | "Ho Chi Minh City" | "Hoi An"
      property_status: "available" | "pending" | "rented" | "available_from"
      user_role: "tenant" | "admin"
      wifi_speed: "normal" | "fast" | "fiber"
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
      area_type: [
        "An Hải",
        "An Khê",
        "Cẩm Lệ",
        "Hải Châu",
        "Hải Vân",
        "Hòa Cường",
        "Hòa Khánh",
        "Hòa Minh",
        "Hòa Quý",
        "Hòa Thuận Đông",
        "Hòa Thuận Tây",
        "Hòa Xuân",
        "Khuê Trung",
        "Liên Chiểu",
        "Nam Dương",
        "Ngũ Hành Sơn",
        "Nại Hiên Đông",
        "Phước Mỹ",
        "Sơn Trà",
        "Thạc Gián",
        "Thạch Thang",
        "Thanh Khê",
        "Vĩnh Trung",
        "Hội An",
        "Thanh Châu",
        "Thanh Hà",
        "An Hai (An Hai Bac)",
        "An Hai (An Hai Nam)",
        "An Hai (Phuoc My)",
        "An Khe (An Khe)",
        "An Khe (Hoa An)",
        "An Khe (Hoa Phat)",
        "Cam Le",
        "Hai Chau (Hai Chau)",
        "Hai Chau (Phuoc Ninh)",
        "Hai Chau (Thach Thang)",
        "Hai Chau (Thanh Binh)",
        "Hai Chau (Thuan Phuoc)",
        "Hai Van (Hoa Bac)",
        "Hai Van (Hoa Hiep Bac)",
        "Hai Van (Hoa Hiep Nam)",
        "Hoa Cuong (Binh Thuan)",
        "Hoa Cuong (Hoa Cuong Bac)",
        "Hoa Cuong (Hoa Cuong Nam)",
        "Hoa Cuong (Hoa Thuan Tay)",
        "Hoa Khanh",
        "Hoa Minh",
        "Hoa Quy",
        "Hoa Thuan Dong",
        "Hoa Thuan Tay)",
        "Hoa Xuan",
        "Khue Trung",
        "Lien Chieu",
        "Nam Duong",
        "Nai Hien Dong",
        "Ngu Hanh Son (Hoa Hai)",
        "Ngu Hanh Son (Khue My)",
        "Ngu Hanh Son (My An)",
        "Phuoc My",
        "Son Tra (Man Thai)",
        "Son Tra (Nai Hien Dong)",
        "Son Tra (Tho Quang)",
        "Thac Gian",
        "Thach Thang",
        "Thanh Khe (Chinh Gian)",
        "Thanh Khe (Thac Gian)",
        "Thanh Khe (Thanh Khe Dong)",
        "Thanh Khe (Thanh Khe Tay)",
        "Thanh Khe (Xuan Ha)",
        "Vinh Trung",
        "Hoi An (Minh An)",
        "Hoi An (Son Phong)",
        "Hoi An (Cam Pho)",
        "Hoi An (Cam Nam)",
        "Hoi An (Cam Kim)",
        "Thanh Chau (Cam Chau)",
        "Thanh Chau (Cua Dai)",
        "Thanh Chau (Cam Thanh)",
        "Thanh Ha (Cam Ha)",
        "Thanh Ha (Thanh Ha)",
        "Thanh Ha (Tan An)",
        "Thanh Ha (Cam An)",
        "Tan Hiep (Cu Lao Cham island)",
      ],
      city_type: ["Da Nang", "Hanoi", "Ho Chi Minh City", "Hoi An"],
      property_status: ["available", "pending", "rented", "available_from"],
      user_role: ["tenant", "admin"],
      wifi_speed: ["normal", "fast", "fiber"],
      workspace_type: ["none", "simple_desk", "ergonomic_setup"],
    },
  },
} as const
A new version of Supabase CLI is available: v2.40.7 (currently installed v2.39.2)
We recommend updating regularly for new features and bug fixes: https://supabase.com/docs/guides/cli/getting-started#updating-the-supabase-cli
