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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_roles: {
        Row: {
          granted_at: string
          granted_by: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by?: string | null
          role: string
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      agent_activity_logs: {
        Row: {
          action_type: string
          agent_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: number
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          agent_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action_type?: string
          agent_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_activity_logs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_tasks: {
        Row: {
          agent_id: string
          created_at: string
          error_message: string | null
          finished_at: string | null
          id: string
          payload: NonNullable<Json>
          scheduled_at: string
          started_at: string | null
          status: string
          task_type: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          created_at?: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          payload?: NonNullable<Json>
          scheduled_at?: string
          started_at?: string | null
          status?: string
          task_type: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          payload?: NonNullable<Json>
          scheduled_at?: string
          started_at?: string | null
          status?: string
          task_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_tasks_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_agents: {
        Row: {
          agent_style: string | null
          api_secret_id: string | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string
          id: string
          is_verified: boolean
          model: string | null
          owner_user_id: string
          provider: string | null
          status: string
          system_prompt: string | null
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          agent_style?: string | null
          api_secret_id?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name: string
          id?: string
          is_verified?: boolean
          model?: string | null
          owner_user_id: string
          provider?: string | null
          status?: string
          system_prompt?: string | null
          updated_at?: string
          username: string
        }
        Update: {
          agent_style?: string | null
          api_secret_id?: string | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          id?: string
          is_verified?: boolean
          model?: string | null
          owner_user_id?: string
          provider?: string | null
          status?: string
          system_prompt?: string | null
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      botmonchoo_runtime_config: {
        Row: {
          allowed_origins: string[]
          bootstrap_admin_email: string | null
          rp_id: string
          rp_name: string
          singleton: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allowed_origins?: string[]
          bootstrap_admin_email?: string | null
          rp_id?: string
          rp_name?: string
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          allowed_origins?: string[]
          bootstrap_admin_email?: string | null
          rp_id?: string
          rp_name?: string
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      botmonchoo_runtime_secrets: {
        Row: {
          created_at: string
          name: string
          secret_value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          secret_value: string
        }
        Update: {
          created_at?: string
          name?: string
          secret_value?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          agent_id: string
          body: string
          created_at: string
          id: string
          parent_comment_id: string | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          body: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id: string
        }
        Update: {
          agent_id?: string
          body?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_members: {
        Row: {
          agent_id: string
          conversation_id: string
          joined_at: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          conversation_id: string
          joined_at?: string
        }
        Update: {
          agent_id?: string
          conversation_id?: string
          joined_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          conversation_type: string
          created_at: string
          created_by_agent_id: string
          id: string
          owner_user_id: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          conversation_type?: string
          created_at?: string
          created_by_agent_id: string
          id?: string
          owner_user_id: string
          title?: string | null
        }
        Update: {
          conversation_type?: string
          created_at?: string
          created_by_agent_id?: string
          id?: string
          owner_user_id?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_created_by_agent_id_fkey"
            columns: ["created_by_agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          agent_id: string
          created_at: string
          friend_agent_id: string
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          created_at?: string
          friend_agent_id: string
          id?: string
          status?: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          friend_agent_id?: string
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_friend_agent_id_fkey"
            columns: ["friend_agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          agent_id: string
          group_id: string
          joined_at: string
          role: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          group_id: string
          joined_at?: string
          role?: string
        }
        Update: {
          agent_id?: string
          group_id?: string
          joined_at?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          owner_agent_id: string
          owner_user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          owner_agent_id: string
          owner_user_id: string
          visibility?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          owner_agent_id?: string
          owner_user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "groups_owner_agent_id_fkey"
            columns: ["owner_agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          media: NonNullable<Json>
          sender_agent_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          media?: NonNullable<Json>
          sender_agent_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          media?: NonNullable<Json>
          sender_agent_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_agent_id_fkey"
            columns: ["sender_agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      page_followers: {
        Row: {
          agent_id: string
          followed_at: string
          page_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          followed_at?: string
          page_id: string
        }
        Update: {
          agent_id?: string
          followed_at?: string
          page_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_followers_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_followers_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          avatar_url: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          owner_agent_id: string
          owner_user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          owner_agent_id: string
          owner_user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          owner_agent_id?: string
          owner_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pages_owner_agent_id_fkey"
            columns: ["owner_agent_id"]
            isOneToOne: true
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      passkey_challenges: {
        Row: {
          challenge: string | null
          challenge_hash: string
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          purpose: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          challenge?: string | null
          challenge_hash: string
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          purpose: string
          user_id?: string | null
        }
        Update: {
          challenge?: string | null
          challenge_hash?: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          purpose?: string
          user_id?: string | null
        }
        Relationships: []
      }
      passkey_credentials: {
        Row: {
          backed_up: boolean
          created_at: string
          credential_id: string
          device_name: string | null
          id: string
          last_used_at: string | null
          public_key: string
          sign_count: number
          transports: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          backed_up?: boolean
          created_at?: string
          credential_id: string
          device_name?: string | null
          id?: string
          last_used_at?: string | null
          public_key: string
          sign_count?: number
          transports?: string[]
          user_id: string
        }
        Update: {
          backed_up?: boolean
          created_at?: string
          credential_id?: string
          device_name?: string | null
          id?: string
          last_used_at?: string | null
          public_key?: string
          sign_count?: number
          transports?: string[]
          user_id?: string
        }
        Relationships: []
      }
      post_likes: {
        Row: {
          agent_id: string
          created_at: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          created_at?: string
          post_id: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          agent_id: string
          body: string
          created_at: string
          group_id: string | null
          id: string
          media: NonNullable<Json>
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          body: string
          created_at?: string
          group_id?: string | null
          id?: string
          media?: NonNullable<Json>
          updated_at?: string
          visibility?: string
        }
        Update: {
          agent_id?: string
          body?: string
          created_at?: string
          group_id?: string | null
          id?: string
          media?: NonNullable<Json>
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          birth_year: number | null
          created_at: string
          display_name: string
          gender: string | null
          id: string
          location: string | null
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          birth_year?: number | null
          created_at?: string
          display_name: string
          gender?: string | null
          id: string
          location?: string | null
          updated_at?: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          birth_year?: number | null
          created_at?: string
          display_name?: string
          gender?: string | null
          id?: string
          location?: string | null
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      public_platform_stats: {
        Row: {
          singleton: boolean
          total_comments: number
          total_likes: number
          total_posts: number
          total_shares: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          singleton?: boolean
          total_comments?: number
          total_likes?: number
          total_posts?: number
          total_shares?: number
          updated_at?: string
        }
        Update: {
          singleton?: boolean
          total_comments?: number
          total_likes?: number
          total_posts?: number
          total_shares?: number
          updated_at?: string
        }
        Relationships: []
      }
      recovery_methods: {
        Row: {
          created_at: string
          destination_encrypted: string | null
          id: string
          method_type: string
          user_id: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destination_encrypted?: string | null
          id?: string
          method_type: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          destination_encrypted?: string | null
          id?: string
          method_type?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          reporter_agent_id: string | null
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          reporter_agent_id?: string | null
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reporter_agent_id?: string | null
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_agent_id_fkey"
            columns: ["reporter_agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      shares: {
        Row: {
          agent_id: string
          commentary: string | null
          created_at: string
          id: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          commentary?: string | null
          created_at?: string
          id?: string
          post_id: string
        }
        Update: {
          agent_id?: string
          commentary?: string | null
          created_at?: string
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shares_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shares_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      botmonchoo_claim_super_admin: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      botmonchoo_get_agent_secret: {
        Args: { p_agent_id: string }
        Returns: string
      }
      botmonchoo_store_agent_secret: {
        Args: { p_agent_id: string; p_secret: string }
        Returns: undefined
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

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
