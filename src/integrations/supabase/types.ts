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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string
          id: string
          performed_by: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
          performed_by?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          performed_by?: string | null
        }
        Relationships: []
      }
      claims: {
        Row: {
          created_at: string
          found_item_id: string
          id: string
          lost_report_id: string | null
          proof: string | null
          status: Database["public"]["Enums"]["claim_status"]
          student_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          found_item_id: string
          id?: string
          lost_report_id?: string | null
          proof?: string | null
          status?: Database["public"]["Enums"]["claim_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          found_item_id?: string
          id?: string
          lost_report_id?: string | null
          proof?: string | null
          status?: Database["public"]["Enums"]["claim_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "claims_found_item_id_fkey"
            columns: ["found_item_id"]
            isOneToOne: false
            referencedRelation: "found_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "claims_lost_report_id_fkey"
            columns: ["lost_report_id"]
            isOneToOne: false
            referencedRelation: "lost_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      found_items: {
        Row: {
          brand: string | null
          category: string
          color: string | null
          created_at: string
          date_found: string
          deposited_by: string
          description: string
          id: string
          image_url: string | null
          location_found: string
          status: Database["public"]["Enums"]["item_status"]
          title: string
          updated_at: string
        }
        Insert: {
          brand?: string | null
          category?: string
          color?: string | null
          created_at?: string
          date_found?: string
          deposited_by: string
          description?: string
          id?: string
          image_url?: string | null
          location_found?: string
          status?: Database["public"]["Enums"]["item_status"]
          title: string
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category?: string
          color?: string | null
          created_at?: string
          date_found?: string
          deposited_by?: string
          description?: string
          id?: string
          image_url?: string | null
          location_found?: string
          status?: Database["public"]["Enums"]["item_status"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      lost_reports: {
        Row: {
          brand: string | null
          category: string
          color: string | null
          created_at: string
          date_lost: string
          description: string
          id: string
          image_url: string | null
          last_seen_location: string
          student_id: string
          title: string
          updated_at: string
        }
        Insert: {
          brand?: string | null
          category?: string
          color?: string | null
          created_at?: string
          date_lost?: string
          description?: string
          id?: string
          image_url?: string | null
          last_seen_location?: string
          student_id: string
          title: string
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category?: string
          color?: string | null
          created_at?: string
          date_lost?: string
          description?: string
          id?: string
          image_url?: string | null
          last_seen_location?: string
          student_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      matches: {
        Row: {
          confidence: number
          created_at: string
          found_item_id: string
          id: string
          last_scored_at: string
          lost_report_id: string
          match_reasons: string[]
          match_summary: string | null
          match_tier: string
          score_breakdown: Json
        }
        Insert: {
          confidence?: number
          created_at?: string
          found_item_id: string
          id?: string
          last_scored_at?: string
          lost_report_id: string
          match_reasons?: string[]
          match_summary?: string | null
          match_tier?: string
          score_breakdown?: Json
        }
        Update: {
          confidence?: number
          created_at?: string
          found_item_id?: string
          id?: string
          last_scored_at?: string
          lost_report_id?: string
          match_reasons?: string[]
          match_summary?: string | null
          match_tier?: string
          score_breakdown?: Json
        }
        Relationships: [
          {
            foreignKeyName: "matches_found_item_id_fkey"
            columns: ["found_item_id"]
            isOneToOne: false
            referencedRelation: "found_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_lost_report_id_fkey"
            columns: ["lost_report_id"]
            isOneToOne: false
            referencedRelation: "lost_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string
          read: boolean
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message: string
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      return_records: {
        Row: {
          created_at: string
          found_item_id: string
          id: string
          notes: string | null
          return_date: string
          staff_verifier: string
          student_email: string
          student_id: string
          student_id_card_number: string
          student_name: string
        }
        Insert: {
          created_at?: string
          found_item_id: string
          id?: string
          notes?: string | null
          return_date?: string
          staff_verifier: string
          student_email: string
          student_id: string
          student_id_card_number: string
          student_name: string
        }
        Update: {
          created_at?: string
          found_item_id?: string
          id?: string
          notes?: string | null
          return_date?: string
          staff_verifier?: string
          student_email?: string
          student_id?: string
          student_id_card_number?: string
          student_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "return_records_found_item_id_fkey"
            columns: ["found_item_id"]
            isOneToOne: false
            referencedRelation: "found_items"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      finalise_item_return: {
        Args: {
          p_claim_id: string
          p_notes?: string | null
          p_student_email: string
          p_student_id_card_number: string
          p_student_name: string
        }
        Returns: undefined
      }
      refresh_found_item_matches: {
        Args: { p_found_item_id: string }
        Returns: {
          confidence: number
          found_item_id: string
          lost_report_id: string
          match_summary: string
          match_tier: string
          should_match: boolean
        }[]
      }
      refresh_my_matches: {
        Args: { p_lost_report_id?: string | null }
        Returns: {
          confidence: number
          found_item_id: string
          lost_report_id: string
          match_summary: string
          match_tier: string
          should_match: boolean
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      run_advanced_matching: {
        Args: {
          p_found_item_id?: string | null
          p_lost_report_id?: string | null
          p_notify?: boolean
        }
        Returns: {
          confidence: number
          found_item_id: string
          lost_report_id: string
          match_summary: string
          match_tier: string
          should_match: boolean
        }[]
      }
      reject_item_claim: { Args: { p_claim_id: string }; Returns: undefined }
      student_claim_item: {
        Args: { p_item_id: string; p_lost_report_id?: string | null }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "student" | "staff" | "admin"
      claim_status: "PENDING" | "APPROVED" | "REJECTED"
      item_status:
        | "STORED"
        | "MATCHED"
        | "CLAIM_REQUESTED"
        | "VERIFIED"
        | "RETURNED"
        | "EXPIRED"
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
      app_role: ["student", "staff", "admin"],
      claim_status: ["PENDING", "APPROVED", "REJECTED"],
      item_status: [
        "STORED",
        "MATCHED",
        "CLAIM_REQUESTED",
        "VERIFIED",
        "RETURNED",
        "EXPIRED",
      ],
    },
  },
} as const
