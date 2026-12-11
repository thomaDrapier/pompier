
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activities": {
                  Row: {
                    "activity_type_id": string,"cree_le": string,"debut": string,"fin": string,"id": string,"modifie_le": string,"note": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_type_id": string,"cree_le"?: string,"debut": string,"fin": string,"id"?: string,"modifie_le"?: string,"note"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "activity_type_id"?: string,"cree_le"?: string,"debut"?: string,"fin"?: string,"id"?: string,"modifie_le"?: string,"note"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activities_activity_type_id_fkey"
      columns: ["activity_type_id"]
isOneToOne: false
      referencedRelation: "activity_types"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activities_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"activity_types": {
                  Row: {
                    "actif": boolean,"code": string,"code_tarif": string | null,"est_astreinte": boolean,"est_intervention": boolean,"id": string,"libelle": string,"ordre": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actif"?: boolean,"code": string,"code_tarif"?: string | null,"est_astreinte"?: boolean,"est_intervention"?: boolean,"id"?: string,"libelle": string,"ordre": number
                  }
                  Update: {
                    "actif"?: boolean,"code"?: string,"code_tarif"?: string | null,"est_astreinte"?: boolean,"est_intervention"?: boolean,"id"?: string,"libelle"?: string,"ordre"?: number
                  }
                  Relationships: [
                    
                  ]
                },"casernes": {
                  Row: {
                    "actif": boolean,"id": string,"libelle": string,"ordre": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actif"?: boolean,"id"?: string,"libelle": string,"ordre": number
                  }
                  Update: {
                    "actif"?: boolean,"id"?: string,"libelle"?: string,"ordre"?: number
                  }
                  Relationships: [
                    
                  ]
                },"grade_base_rates": {
                  Row: {
                    "date_effet": string,"grade_id": string,"id": string,"montant_horaire": number
                  }
                  ComputedFields: never
                  Insert: {
                    "date_effet": string,"grade_id": string,"id"?: string,"montant_horaire": number
                  }
                  Update: {
                    "date_effet"?: string,"grade_id"?: string,"id"?: string,"montant_horaire"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "grade_base_rates_grade_id_fkey"
      columns: ["grade_id"]
isOneToOne: false
      referencedRelation: "grades"
      referencedColumns: ["id"]
    }
                  ]
                },"grades": {
                  Row: {
                    "actif": boolean,"id": string,"libelle": string,"ordre": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actif"?: boolean,"id"?: string,"libelle": string,"ordre": number
                  }
                  Update: {
                    "actif"?: boolean,"id"?: string,"libelle"?: string,"ordre"?: number
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "actif": boolean,"caserne_id": string | null,"id": string,"nom": string | null,"prenom": string | null,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actif"?: boolean,"caserne_id"?: string | null,"id": string,"nom"?: string | null,"prenom"?: string | null,"role"?: string
                  }
                  Update: {
                    "actif"?: boolean,"caserne_id"?: string | null,"id"?: string,"nom"?: string | null,"prenom"?: string | null,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_caserne_id_fkey"
      columns: ["caserne_id"]
isOneToOne: false
      referencedRelation: "casernes"
      referencedColumns: ["id"]
    }
                  ]
                },"tarif_coefficients": {
                  Row: {
                    "code": string,"coefficient": number,"date_effet": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"coefficient": number,"date_effet": string,"id"?: string
                  }
                  Update: {
                    "code"?: string,"coefficient"?: number,"date_effet"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_grade_history": {
                  Row: {
                    "date_effet": string,"grade_id": string,"id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "date_effet": string,"grade_id": string,"id"?: string,"user_id": string
                  }
                  Update: {
                    "date_effet"?: string,"grade_id"?: string,"id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_grade_history_grade_id_fkey"
      columns: ["grade_id"]
isOneToOne: false
      referencedRelation: "grades"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_grade_history_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"nature_utilisee":
{ Args: { "p_activity_type_id": string }; Returns: boolean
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
