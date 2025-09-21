export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      properties: {
        Row: {
          address: string
          area: string | null
          available_from: string | null
          bathrooms: number
          bedrooms: number
          city: string
          created_at: string
          deposit_vnd: number | null
          description: string | null
          floor_number: number | null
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
          latitude: number | null
          longitude: number | null
          max_tenants: number | null
          min_rental_period: number
          monthly_rent_vnd: number
          notes_private: string | null
          size_sqm: number | null
          status: string | null
          title: string
          ward: string | null
          wifi_speed: string | null
          workspace_type: string | null
        }
        Insert: {
          address: string
          area?: string | null
          available_from?: string | null
          bathrooms?: number
          bedrooms?: number
          city: string
          created_at?: string
          deposit_vnd?: number | null
          description?: string | null
          floor_number?: number | null
          has_air_conditioning?: boolean
          has_balcony?: boolean
          has_elevator?: boolean
          has_gym?: boolean
          has_kitchen?: boolean
          has_moped_parking?: boolean
          has_parking?: boolean
          has_pool?: boolean
          has_tv?: boolean
          has_washing_machine?: boolean
          id?: string
          is_airy?: boolean
          is_beachfront?: boolean
          is_bright?: boolean
          is_featured?: boolean
          is_furnished?: boolean
          is_pet_friendly?: boolean
          is_riverfront?: boolean
          is_serviced?: boolean
          latitude?: number | null
          longitude?: number | null
          max_tenants?: number | null
          min_rental_period?: number
          monthly_rent_vnd: number
          notes_private?: string | null
          size_sqm?: number | null
          status?: string | null
          title: string
          ward?: string | null
          wifi_speed?: string | null
          workspace_type?: string | null
        }
        Update: {
          address?: string
          area?: string | null
          available_from?: string | null
          bathrooms?: number
          bedrooms?: number
          city?: string
          created_at?: string
          deposit_vnd?: number | null
          description?: string | null
          floor_number?: number | null
          has_air_conditioning?: boolean
          has_balcony?: boolean
          has_elevator?: boolean
          has_gym?: boolean
          has_kitchen?: boolean
          has_moped_parking?: boolean
          has_parking?: boolean
          has_pool?: boolean
          has_tv?: boolean
          has_washing_machine?: boolean
          id?: string
          is_airy?: boolean
          is_beachfront?: boolean
          is_bright?: boolean
          is_featured?: boolean
          is_furnished?: boolean
          is_pet_friendly?: boolean
          is_riverfront?: boolean
          is_serviced?: boolean
          latitude?: number | null
          longitude?: number | null
          max_tenants?: number | null
          min_rental_period?: number
          monthly_rent_vnd?: number
          notes_private?: string | null
          size_sqm?: number | null
          status?: string | null
          title?: string
          ward?: string | null
          wifi_speed?: string | null
          workspace_type?: string | null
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
          sort_order: number
        }
        Insert: {
          alt_text?: string | null
          created_at?: string
          id?: string
          image_url: string
          property_id: string
          sort_order?: number
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          id?: string
          image_url?: string
          property_id?: string
          sort_order?: number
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
      saved_searches: {
        Row: {
          id: string
          name: string
          search_criteria: Json
          user_id: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          search_criteria: Json
          user_id: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          search_criteria?: Json
          user_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_searches_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_favorites: {
        Row: {
          created_at: string
          property_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          property_id: string
          user_id: string
        }
        Update: {
          created_at?: string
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
          {
            foreignKeyName: "user_favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      search_properties: {
        Args: {
          p_query: string
          p_city: string
          p_area: string
          p_ward: string
          p_min_price: number
          p_max_price: number
          p_min_bedrooms: number
          p_min_bathrooms: number
          p_amenities: string[]
          p_has_moped_parking: boolean
          p_is_beachfront: boolean
          p_is_riverfront: boolean
          p_wifi_speed: string
          p_workspace_type: string
          p_check_in: string
          p_guests: number
          p_max_tenants: number
          p_min_rental_period: number
        }
        Returns: {
          address: string
          area: string | null
          available_from: string | null
          bathrooms: number
          bedrooms: number
          city: string
          created_at: string
          deposit_vnd: number | null
          description: string | null
          floor_number: number | null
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
          latitude: number | null
          longitude: number | null
          max_tenants: number | null
          min_rental_period: number
          monthly_rent_vnd: number
          notes_private: string | null
          size_sqm: number | null
          status: string | null
          title: string
          ward: string | null
          wifi_speed: string | null
          workspace_type: string | null
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database[Extract<keyof Database, "public">]

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  PublicTableNameOrOptions extends
    | keyof PublicSchema["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  PublicEnumNameOrOptions extends
    | keyof PublicSchema["Enums"]
    | { schema: keyof Database },
  EnumName extends PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never
