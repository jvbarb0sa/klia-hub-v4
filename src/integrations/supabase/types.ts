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
      approvals: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string
          id: string
          photo_urls: string[]
          project_id: string
          requested_by: string
          responded_at: string | null
          responded_by: string | null
          response_note: string | null
          stage_id: string | null
          status: Database["public"]["Enums"]["approval_status"]
          title: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          photo_urls?: string[]
          project_id: string
          requested_by: string
          responded_at?: string | null
          responded_by?: string | null
          response_note?: string | null
          stage_id?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          title: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          photo_urls?: string[]
          project_id?: string
          requested_by?: string
          responded_at?: string | null
          responded_by?: string | null
          response_note?: string | null
          stage_id?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "approvals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "stages"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          id: string
          new_value: Json | null
          old_value: Json | null
          record_id: string
          table_name: string
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          record_id: string
          table_name: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          record_id?: string
          table_name?: string
          user_id?: string
        }
        Relationships: []
      }
      board_materials: {
        Row: {
          baixa: boolean
          board_id: string | null
          codigo: string
          comprado: number
          created_at: string
          descricao: string
          estoque: number
          fabricante: string
          id: string
          necessaria: number
          prazo: string | null
          reservado: number
          tipo: string
        }
        Insert: {
          baixa?: boolean
          board_id?: string | null
          codigo: string
          comprado?: number
          created_at?: string
          descricao?: string
          estoque?: number
          fabricante?: string
          id?: string
          necessaria?: number
          prazo?: string | null
          reservado?: number
          tipo?: string
        }
        Update: {
          baixa?: boolean
          board_id?: string | null
          codigo?: string
          comprado?: number
          created_at?: string
          descricao?: string
          estoque?: number
          fabricante?: string
          id?: string
          necessaria?: number
          prazo?: string | null
          reservado?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "board_materials_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "project_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_event_attendees: {
        Row: {
          deleted_at: string | null
          event_id: string
          id: string
          notified_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          deleted_at?: string | null
          event_id: string
          id?: string
          notified_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          deleted_at?: string | null
          event_id?: string
          id?: string
          notified_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_event_attendees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "calendar_events"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          all_day: boolean
          color_override: string | null
          created_at: string
          deleted_at: string | null
          description: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          exception_date: string | null
          external_id: string | null
          external_source: string | null
          id: string
          is_deleted: boolean
          is_exception: boolean
          location: string | null
          recurrence_parent_id: string | null
          recurrence_rule: string | null
          related_entity_id: string | null
          related_entity_type: string | null
          starts_at: string
          title: string
          updated_at: string
          user_id: string
          visibility: Database["public"]["Enums"]["event_visibility"]
        }
        Insert: {
          all_day?: boolean
          color_override?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          ends_at: string
          event_type?: Database["public"]["Enums"]["event_type"]
          exception_date?: string | null
          external_id?: string | null
          external_source?: string | null
          id?: string
          is_deleted?: boolean
          is_exception?: boolean
          location?: string | null
          recurrence_parent_id?: string | null
          recurrence_rule?: string | null
          related_entity_id?: string | null
          related_entity_type?: string | null
          starts_at: string
          title: string
          updated_at?: string
          user_id: string
          visibility?: Database["public"]["Enums"]["event_visibility"]
        }
        Update: {
          all_day?: boolean
          color_override?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          ends_at?: string
          event_type?: Database["public"]["Enums"]["event_type"]
          exception_date?: string | null
          external_id?: string | null
          external_source?: string | null
          id?: string
          is_deleted?: boolean
          is_exception?: boolean
          location?: string | null
          recurrence_parent_id?: string | null
          recurrence_rule?: string | null
          related_entity_id?: string | null
          related_entity_type?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
          user_id?: string
          visibility?: Database["public"]["Enums"]["event_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_recurrence_parent_id_fkey"
            columns: ["recurrence_parent_id"]
            isOneToOne: false
            referencedRelation: "calendar_events"
            referencedColumns: ["id"]
          },
        ]
      }
      calls: {
        Row: {
          attendees: string[]
          date: string
          deleted_at: string | null
          duration: number | null
          id: string
          notes: string | null
          project_id: string
          status: Database["public"]["Enums"]["call_status"]
          title: string
        }
        Insert: {
          attendees?: string[]
          date: string
          deleted_at?: string | null
          duration?: number | null
          id: string
          notes?: string | null
          project_id: string
          status?: Database["public"]["Enums"]["call_status"]
          title: string
        }
        Update: {
          attendees?: string[]
          date?: string
          deleted_at?: string | null
          duration?: number | null
          id?: string
          notes?: string | null
          project_id?: string
          status?: Database["public"]["Enums"]["call_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "calls_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_items: {
        Row: {
          completed: boolean
          completed_at: string | null
          deleted_at: string | null
          id: string
          label: string
          order: number
          stage_id: string
        }
        Insert: {
          completed?: boolean
          completed_at?: string | null
          deleted_at?: string | null
          id: string
          label: string
          order?: number
          stage_id: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          deleted_at?: string | null
          id?: string
          label?: string
          order?: number
          stage_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_items_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "stages"
            referencedColumns: ["id"]
          },
        ]
      }
      client_users: {
        Row: {
          client_id: string
          id: string
          portal_role: Database["public"]["Enums"]["portal_role"]
          user_id: string
        }
        Insert: {
          client_id: string
          id?: string
          portal_role?: Database["public"]["Enums"]["portal_role"]
          user_id: string
        }
        Update: {
          client_id?: string
          id?: string
          portal_role?: Database["public"]["Enums"]["portal_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_users_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          cnpj: string | null
          company: string
          deleted_at: string | null
          email: string
          id: string
          logo_url: string | null
          name: string
          phone: string | null
        }
        Insert: {
          cnpj?: string | null
          company: string
          deleted_at?: string | null
          email: string
          id: string
          logo_url?: string | null
          name: string
          phone?: string | null
        }
        Update: {
          cnpj?: string | null
          company?: string
          deleted_at?: string | null
          email?: string
          id?: string
          logo_url?: string | null
          name?: string
          phone?: string | null
        }
        Relationships: []
      }
      comments: {
        Row: {
          author_id: string
          author_name: string
          content: string
          created_at: string
          deleted_at: string | null
          id: string
          update_id: string
        }
        Insert: {
          author_id: string
          author_name: string
          content: string
          created_at?: string
          deleted_at?: string | null
          id: string
          update_id: string
        }
        Update: {
          author_id?: string
          author_name?: string
          content?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          update_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "updates"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_members: {
        Row: {
          conversation_id: string
          id: string
          joined_at: string
          last_read_at: string | null
          muted_until: string | null
          role: Database["public"]["Enums"]["conversation_member_role"]
          user_id: string
        }
        Insert: {
          conversation_id: string
          id?: string
          joined_at?: string
          last_read_at?: string | null
          muted_until?: string | null
          role?: Database["public"]["Enums"]["conversation_member_role"]
          user_id: string
        }
        Update: {
          conversation_id?: string
          id?: string
          joined_at?: string
          last_read_at?: string | null
          muted_until?: string | null
          role?: Database["public"]["Enums"]["conversation_member_role"]
          user_id?: string
        }
        Relationships: [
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
          created_at: string
          created_by: string | null
          description: string | null
          icon: string | null
          id: string
          is_pinned: boolean
          name: string | null
          type: Database["public"]["Enums"]["conversation_type"]
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_pinned?: boolean
          name?: string | null
          type: Database["public"]["Enums"]["conversation_type"]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          is_pinned?: boolean
          name?: string | null
          type?: Database["public"]["Enums"]["conversation_type"]
        }
        Relationships: []
      }
      costs: {
        Row: {
          amount: number
          category: Database["public"]["Enums"]["cost_category"]
          date: string
          deleted_at: string | null
          description: string
          id: string
          invoice: string | null
          project_id: string
          stage_id: string | null
          status: Database["public"]["Enums"]["cost_status"]
          vendor: string | null
        }
        Insert: {
          amount?: number
          category?: Database["public"]["Enums"]["cost_category"]
          date?: string
          deleted_at?: string | null
          description: string
          id: string
          invoice?: string | null
          project_id: string
          stage_id?: string | null
          status?: Database["public"]["Enums"]["cost_status"]
          vendor?: string | null
        }
        Update: {
          amount?: number
          category?: Database["public"]["Enums"]["cost_category"]
          date?: string
          deleted_at?: string | null
          description?: string
          id?: string
          invoice?: string | null
          project_id?: string
          stage_id?: string | null
          status?: Database["public"]["Enums"]["cost_status"]
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "costs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "costs_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "stages"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_digest_config: {
        Row: {
          enabled: boolean
          id: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          enabled?: boolean
          id?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          enabled?: boolean
          id?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      daily_digest_log: {
        Row: {
          created_at: string
          digest_date: string
          error_message: string | null
          id: string
          recipient_email: string
          status: string
          summary: Json | null
          triggered_by: string
        }
        Insert: {
          created_at?: string
          digest_date: string
          error_message?: string | null
          id?: string
          recipient_email: string
          status: string
          summary?: Json | null
          triggered_by?: string
        }
        Update: {
          created_at?: string
          digest_date?: string
          error_message?: string | null
          id?: string
          recipient_email?: string
          status?: string
          summary?: Json | null
          triggered_by?: string
        }
        Relationships: []
      }
      daily_digest_recipients: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          email: string
          id: string
          name: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          name?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      dev_logs: {
        Row: {
          author: string
          body: string
          category: string | null
          changes: string[]
          created_at: string
          date: string
          description: string | null
          id: string
          tags: string[]
          title: string
        }
        Insert: {
          author?: string
          body?: string
          category?: string | null
          changes?: string[]
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          tags?: string[]
          title: string
        }
        Update: {
          author?: string
          body?: string
          category?: string | null
          changes?: string[]
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          tags?: string[]
          title?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          deleted_at: string | null
          id: string
          name: string
          project_id: string
          size: string | null
          type: Database["public"]["Enums"]["document_type"]
          uploaded_at: string
          uploaded_by: string
          url: string
        }
        Insert: {
          deleted_at?: string | null
          id: string
          name: string
          project_id: string
          size?: string | null
          type?: Database["public"]["Enums"]["document_type"]
          uploaded_at?: string
          uploaded_by: string
          url: string
        }
        Update: {
          deleted_at?: string | null
          id?: string
          name?: string
          project_id?: string
          size?: string | null
          type?: Database["public"]["Enums"]["document_type"]
          uploaded_at?: string
          uploaded_by?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      installments: {
        Row: {
          amount: number
          blocks_delivery: boolean
          blocks_production: boolean
          created_at: string
          deleted_at: string | null
          description: string
          due_date: string
          id: string
          notes: string | null
          order: number
          project_id: string
          status: Database["public"]["Enums"]["installment_status"]
          updated_at: string
        }
        Insert: {
          amount?: number
          blocks_delivery?: boolean
          blocks_production?: boolean
          created_at?: string
          deleted_at?: string | null
          description: string
          due_date: string
          id?: string
          notes?: string | null
          order?: number
          project_id: string
          status?: Database["public"]["Enums"]["installment_status"]
          updated_at?: string
        }
        Update: {
          amount?: number
          blocks_delivery?: boolean
          blocks_production?: boolean
          created_at?: string
          deleted_at?: string | null
          description?: string
          due_date?: string
          id?: string
          notes?: string | null
          order?: number
          project_id?: string
          status?: Database["public"]["Enums"]["installment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "installments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_logs: {
        Row: {
          board_id: string | null
          created_at: string
          descricao: string | null
          id: string
          material_code: string
          order_id: string | null
          quantidade: number
          tipo: string
          user_id: string | null
        }
        Insert: {
          board_id?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          material_code: string
          order_id?: string | null
          quantidade?: number
          tipo: string
          user_id?: string | null
        }
        Update: {
          board_id?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          material_code?: string
          order_id?: string | null
          quantidade?: number
          tipo?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_logs_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "project_boards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      login_failure_log: {
        Row: {
          created_at: string
          email_hash: string
          failure_count: number
          id: string
          ip: unknown
          user_agent: string | null
          window_end: string
          window_start: string
        }
        Insert: {
          created_at?: string
          email_hash: string
          failure_count: number
          id?: string
          ip?: unknown
          user_agent?: string | null
          window_end?: string
          window_start: string
        }
        Update: {
          created_at?: string
          email_hash?: string
          failure_count?: number
          id?: string
          ip?: unknown
          user_agent?: string | null
          window_end?: string
          window_start?: string
        }
        Relationships: []
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reads: {
        Row: {
          id: string
          message_id: string
          read_at: string
          user_id: string
        }
        Insert: {
          id?: string
          message_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          id?: string
          message_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reads_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          deleted_at: string | null
          file_name: string | null
          file_size: string | null
          file_url: string | null
          id: string
          is_pinned: boolean
          reply_to_id: string | null
          sender_id: string | null
          type: Database["public"]["Enums"]["message_type"]
          updated_at: string | null
        }
        Insert: {
          content?: string
          conversation_id: string
          created_at?: string
          deleted_at?: string | null
          file_name?: string | null
          file_size?: string | null
          file_url?: string | null
          id?: string
          is_pinned?: boolean
          reply_to_id?: string | null
          sender_id?: string | null
          type?: Database["public"]["Enums"]["message_type"]
          updated_at?: string | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          deleted_at?: string | null
          file_name?: string | null
          file_size?: string | null
          file_url?: string | null
          id?: string
          is_pinned?: boolean
          reply_to_id?: string | null
          sender_id?: string | null
          type?: Database["public"]["Enums"]["message_type"]
          updated_at?: string | null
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
            foreignKeyName: "messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          deep_link: string | null
          email_sent: boolean
          id: string
          metadata: Json | null
          priority: Database["public"]["Enums"]["notification_priority"]
          project_id: string | null
          read: boolean
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          body?: string
          created_at?: string
          deep_link?: string | null
          email_sent?: boolean
          id?: string
          metadata?: Json | null
          priority?: Database["public"]["Enums"]["notification_priority"]
          project_id?: string | null
          read?: boolean
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          deep_link?: string | null
          email_sent?: boolean
          id?: string
          metadata?: Json | null
          priority?: Database["public"]["Enums"]["notification_priority"]
          project_id?: string | null
          read?: boolean
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          date: string
          deleted_at: string | null
          id: string
          installment_id: string
          method: string | null
          notes: string | null
          project_id: string
          proof_url: string | null
          receipt_url: string | null
          registered_by: string | null
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          date?: string
          deleted_at?: string | null
          id?: string
          installment_id: string
          method?: string | null
          notes?: string | null
          project_id: string
          proof_url?: string | null
          receipt_url?: string | null
          registered_by?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          deleted_at?: string | null
          id?: string
          installment_id?: string
          method?: string | null
          notes?: string | null
          project_id?: string
          proof_url?: string | null
          receipt_url?: string | null
          registered_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_installment_id_fkey"
            columns: ["installment_id"]
            isOneToOne: false
            referencedRelation: "installments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          nda_signed: boolean
          nda_signed_at: string | null
          onboarding_completed: boolean
          phone: string
          social_hub_access: boolean
          title: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id: string
          nda_signed?: boolean
          nda_signed_at?: string | null
          onboarding_completed?: boolean
          phone?: string
          social_hub_access?: boolean
          title?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          nda_signed?: boolean
          nda_signed_at?: string | null
          onboarding_completed?: boolean
          phone?: string
          social_hub_access?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_boards: {
        Row: {
          codigo: string
          created_at: string
          detalhado: boolean
          id: string
          norma: string | null
          project_id: string | null
          qtd: number
          tipo: string
        }
        Insert: {
          codigo: string
          created_at?: string
          detalhado?: boolean
          id?: string
          norma?: string | null
          project_id?: string | null
          qtd?: number
          tipo?: string
        }
        Update: {
          codigo?: string
          created_at?: string
          detalhado?: boolean
          id?: string
          norma?: string | null
          project_id?: string | null
          qtd?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_boards_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_photos: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          project_id: string
          stage_id: string | null
          uploaded_by: string | null
          url: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          project_id: string
          stage_id?: string | null
          uploaded_by?: string | null
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          project_id?: string
          stage_id?: string | null
          uploaded_by?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_photos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_photos_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "stages"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          address: string | null
          budget: number
          cep: string | null
          city: string | null
          client_id: string
          current_stage_id: string | null
          deadline: string
          deleted_at: string | null
          description: string
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          neighborhood: string | null
          spent: number
          start_date: string
          state: string | null
          status: Database["public"]["Enums"]["project_status"]
        }
        Insert: {
          address?: string | null
          budget?: number
          cep?: string | null
          city?: string | null
          client_id: string
          current_stage_id?: string | null
          deadline: string
          deleted_at?: string | null
          description?: string
          id: string
          latitude?: number | null
          longitude?: number | null
          name: string
          neighborhood?: string | null
          spent?: number
          start_date: string
          state?: string | null
          status?: Database["public"]["Enums"]["project_status"]
        }
        Update: {
          address?: string | null
          budget?: number
          cep?: string | null
          city?: string | null
          client_id?: string
          current_stage_id?: string | null
          deadline?: string
          deleted_at?: string | null
          description?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          neighborhood?: string | null
          spent?: number
          start_date?: string
          state?: string | null
          status?: Database["public"]["Enums"]["project_status"]
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_items: {
        Row: {
          created_at: string
          descricao: string
          fabricante: string
          id: string
          material_code: string
          order_id: string | null
          quadros_relacionados: string | null
          quantidade: number
        }
        Insert: {
          created_at?: string
          descricao?: string
          fabricante?: string
          id?: string
          material_code: string
          order_id?: string | null
          quadros_relacionados?: string | null
          quantidade?: number
        }
        Update: {
          created_at?: string
          descricao?: string
          fabricante?: string
          id?: string
          material_code?: string
          order_id?: string | null
          quadros_relacionados?: string | null
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          created_at: string
          fornecedor: string
          id: string
          prazo: string | null
          project_id: string | null
          status: string
          total_unidades: number
        }
        Insert: {
          created_at?: string
          fornecedor?: string
          id?: string
          prazo?: string | null
          project_id?: string | null
          status?: string
          total_unidades?: number
        }
        Update: {
          created_at?: string
          fornecedor?: string
          id?: string
          prazo?: string | null
          project_id?: string | null
          status?: string
          total_unidades?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      system_flags: {
        Row: {
          category: string
          created_at: string
          description: string | null
          enabled: boolean
          key: string
          label: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          enabled?: boolean
          key: string
          label: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          enabled?: boolean
          key?: string
          label?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      silence_alerts: {
        Row: {
          client_id: string
          days_silent: number
          id: string
          last_activity_at: string | null
          project_id: string
          promised_return_at: string
          sent_at: string
        }
        Insert: {
          client_id: string
          days_silent: number
          id?: string
          last_activity_at?: string | null
          project_id: string
          promised_return_at: string
          sent_at?: string
        }
        Update: {
          client_id?: string
          days_silent?: number
          id?: string
          last_activity_at?: string | null
          project_id?: string
          promised_return_at?: string
          sent_at?: string
        }
        Relationships: []
      }
      social_creative_assets: {
        Row: {
          asset_type: string
          created_at: string
          created_by: string | null
          creative_id: string
          description: string
          external_url: string | null
          file_path: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          asset_type?: string
          created_at?: string
          created_by?: string | null
          creative_id: string
          description?: string
          external_url?: string | null
          file_path?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          asset_type?: string
          created_at?: string
          created_by?: string | null
          creative_id?: string
          description?: string
          external_url?: string | null
          file_path?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      social_creative_comments: {
        Row: {
          author_id: string
          content: string
          created_at: string
          creative_id: string
          id: string
          updated_at: string
        }
        Insert: {
          author_id: string
          content: string
          created_at?: string
          creative_id: string
          id?: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          creative_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      social_creative_versions: {
        Row: {
          approval_note: string
          caption: string
          change_reason: string
          cover_url: string | null
          created_at: string
          creative_id: string
          id: string
          requested_by: string | null
        }
        Insert: {
          approval_note?: string
          caption?: string
          change_reason?: string
          cover_url?: string | null
          created_at?: string
          creative_id: string
          id?: string
          requested_by?: string | null
        }
        Update: {
          approval_note?: string
          caption?: string
          change_reason?: string
          cover_url?: string | null
          created_at?: string
          creative_id?: string
          id?: string
          requested_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "social_creative_versions_creative_id_fkey"
            columns: ["creative_id"]
            isOneToOne: false
            referencedRelation: "social_creatives"
            referencedColumns: ["id"]
          },
        ]
      }
      social_creatives: {
        Row: {
          approval_note: string
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          campaign: string
          caption: string
          channel: Database["public"]["Enums"]["social_creative_channel"]
          cover_url: string | null
          created_at: string
          created_by: string | null
          custom_checklist: Json | null
          format: string
          id: string
          notes: string
          owner: string
          planned_date: string
          post_url: string | null
          posted_date: string | null
          priority: Database["public"]["Enums"]["social_creative_priority"]
          status: Database["public"]["Enums"]["social_creative_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          approval_note?: string
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          campaign?: string
          caption?: string
          channel?: Database["public"]["Enums"]["social_creative_channel"]
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          custom_checklist?: Json | null
          format?: string
          id?: string
          notes?: string
          owner?: string
          planned_date?: string
          post_url?: string | null
          posted_date?: string | null
          priority?: Database["public"]["Enums"]["social_creative_priority"]
          status?: Database["public"]["Enums"]["social_creative_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          approval_note?: string
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          campaign?: string
          caption?: string
          channel?: Database["public"]["Enums"]["social_creative_channel"]
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          custom_checklist?: Json | null
          format?: string
          id?: string
          notes?: string
          owner?: string
          planned_date?: string
          post_url?: string | null
          posted_date?: string | null
          priority?: Database["public"]["Enums"]["social_creative_priority"]
          status?: Database["public"]["Enums"]["social_creative_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      social_hub_access_attempts: {
        Row: {
          attempted_email: string
          created_at: string
          id: string
          path: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          attempted_email?: string
          created_at?: string
          id?: string
          path?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          attempted_email?: string
          created_at?: string
          id?: string
          path?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      stages: {
        Row: {
          deleted_at: string | null
          end_date: string
          id: string
          leader_id: string
          member_ids: string[]
          name: string
          order: number
          progress: number
          project_id: string
          start_date: string
          status: Database["public"]["Enums"]["stage_status"]
        }
        Insert: {
          deleted_at?: string | null
          end_date: string
          id: string
          leader_id: string
          member_ids?: string[]
          name: string
          order: number
          progress?: number
          project_id: string
          start_date: string
          status?: Database["public"]["Enums"]["stage_status"]
        }
        Update: {
          deleted_at?: string | null
          end_date?: string
          id?: string
          leader_id?: string
          member_ids?: string[]
          name?: string
          order?: number
          progress?: number
          project_id?: string
          start_date?: string
          status?: Database["public"]["Enums"]["stage_status"]
        }
        Relationships: [
          {
            foreignKeyName: "stages_leader_id_fkey"
            columns: ["leader_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          avatar: string | null
          deleted_at: string | null
          email: string
          id: string
          name: string
          role: string
        }
        Insert: {
          avatar?: string | null
          deleted_at?: string | null
          email: string
          id: string
          name: string
          role: string
        }
        Update: {
          avatar?: string | null
          deleted_at?: string | null
          email?: string
          id?: string
          name?: string
          role?: string
        }
        Relationships: []
      }
      tickets: {
        Row: {
          attachments: string[]
          created_at: string
          deleted_at: string | null
          description: string
          id: string
          internal_note: string | null
          project_id: string
          requested_by: string
          resolved_at: string | null
          status: Database["public"]["Enums"]["ticket_status"]
          type: Database["public"]["Enums"]["ticket_type"]
          updated_at: string
          urgency: Database["public"]["Enums"]["ticket_urgency"]
        }
        Insert: {
          attachments?: string[]
          created_at?: string
          deleted_at?: string | null
          description: string
          id?: string
          internal_note?: string | null
          project_id: string
          requested_by: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["ticket_status"]
          type: Database["public"]["Enums"]["ticket_type"]
          updated_at?: string
          urgency?: Database["public"]["Enums"]["ticket_urgency"]
        }
        Update: {
          attachments?: string[]
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          internal_note?: string | null
          project_id?: string
          requested_by?: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["ticket_status"]
          type?: Database["public"]["Enums"]["ticket_type"]
          updated_at?: string
          urgency?: Database["public"]["Enums"]["ticket_urgency"]
        }
        Relationships: []
      }
      updates: {
        Row: {
          author_id: string
          content: string
          created_at: string
          deleted_at: string | null
          id: string
          is_client_visible: boolean
          project_id: string
          stage_id: string | null
          title: string
        }
        Insert: {
          author_id: string
          content?: string
          created_at?: string
          deleted_at?: string | null
          id: string
          is_client_visible?: boolean
          project_id: string
          stage_id?: string | null
          title: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_client_visible?: boolean
          project_id?: string
          stage_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "updates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "updates_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "stages"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          internal_access_level: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          internal_access_level?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          internal_access_level?: string | null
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
      accessible_project_ids: { Args: { _user_id: string }; Returns: string[] }
      assert_client_portal_access: {
        Args: { _active_client_id: string; _user_id: string }
        Returns: boolean
      }
      can_access_client: {
        Args: { _client_id: string; _user_id: string }
        Returns: boolean
      }
      get_client_portal_approvals: {
        Args: { _active_client_id: string }
        Returns: {
          created_at: string
          deleted_at: string | null
          description: string
          id: string
          photo_urls: string[]
          project_id: string
          requested_by: string
          responded_at: string | null
          responded_by: string | null
          response_note: string | null
          stage_id: string | null
          status: Database["public"]["Enums"]["approval_status"]
          title: string
        }[]
        SetofOptions: {
          from: "*"
          to: "approvals"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_client_portal_calls: {
        Args: { _active_client_id: string }
        Returns: {
          attendees: string[]
          date: string
          deleted_at: string | null
          duration: number | null
          id: string
          notes: string | null
          project_id: string
          status: Database["public"]["Enums"]["call_status"]
          title: string
        }[]
        SetofOptions: {
          from: "*"
          to: "calls"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_client_portal_documents: {
        Args: { _active_client_id: string }
        Returns: {
          deleted_at: string | null
          id: string
          name: string
          project_id: string
          size: string | null
          type: Database["public"]["Enums"]["document_type"]
          uploaded_at: string
          uploaded_by: string
          url: string
        }[]
        SetofOptions: {
          from: "*"
          to: "documents"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_client_portal_installments: {
        Args: { _active_client_id: string }
        Returns: {
          amount: number
          blocks_delivery: boolean
          blocks_production: boolean
          created_at: string
          deleted_at: string | null
          description: string
          due_date: string
          id: string
          notes: string | null
          order: number
          project_id: string
          status: Database["public"]["Enums"]["installment_status"]
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "installments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_client_portal_payments: {
        Args: { _active_client_id: string }
        Returns: {
          amount: number
          created_at: string
          date: string
          deleted_at: string | null
          id: string
          installment_id: string
          method: string | null
          notes: string | null
          project_id: string
          proof_url: string | null
          receipt_url: string | null
          registered_by: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_client_portal_projects: {
        Args: { _active_client_id: string }
        Returns: {
          address: string | null
          budget: number
          cep: string | null
          city: string | null
          client_id: string
          current_stage_id: string | null
          deadline: string
          deleted_at: string | null
          description: string
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          neighborhood: string | null
          spent: number
          start_date: string
          state: string | null
          status: Database["public"]["Enums"]["project_status"]
        }[]
        SetofOptions: {
          from: "*"
          to: "projects"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_client_portal_stages: {
        Args: { _active_client_id: string }
        Returns: {
          deleted_at: string | null
          end_date: string
          id: string
          leader_id: string
          member_ids: string[]
          name: string
          order: number
          progress: number
          project_id: string
          start_date: string
          status: Database["public"]["Enums"]["stage_status"]
        }[]
        SetofOptions: {
          from: "*"
          to: "stages"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_client_portal_updates: {
        Args: { _active_client_id: string }
        Returns: {
          created_at: string
          id: string
          project_id: string
          title: string
        }[]
      }
      get_user_calendar: {
        Args: { _range_end: string; _range_start: string; _user_id: string }
        Returns: {
          all_day: boolean
          color_override: string
          created_at: string
          description: string
          ends_at: string
          event_type: string
          exception_date: string
          external_id: string
          external_source: string
          id: string
          is_exception: boolean
          location: string
          recurrence_parent_id: string
          recurrence_rule: string
          related_entity_id: string
          related_entity_type: string
          source: string
          starts_at: string
          title: string
          updated_at: string
          user_id: string
          visibility: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_social_hub_access: { Args: { _user_id: string }; Returns: boolean }
      is_admin: { Args: { check_user_id: string }; Returns: boolean }
      is_flag_enabled: { Args: { flag_key: string }; Returns: boolean }
      log_omni_access: { Args: { context?: Json }; Returns: undefined }
      log_simulation_access: {
        Args: { target_client_id: string; event?: string }
        Returns: undefined
      }
      is_conversation_member: {
        Args: { _conversation_id: string; _user_id: string }
        Returns: boolean
      }
      list_managed_users: {
        Args: never
        Returns: {
          account_type: string
          avatar_url: string
          client_id: string
          company: string
          created_at: string
          email: string
          email_confirmed_at: string
          full_name: string
          is_banned: boolean
          last_sign_in_at: string
          onboarding_completed: boolean
          phone: string
          portal_role: string
          title: string
          user_id: string
        }[]
      }
      notify_project_users: {
        Args: {
          _body: string
          _deep_link?: string
          _exclude_user_id?: string
          _metadata?: Json
          _priority: Database["public"]["Enums"]["notification_priority"]
          _project_id: string
          _role_filter?: Database["public"]["Enums"]["app_role"]
          _title: string
          _type: Database["public"]["Enums"]["notification_type"]
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "client" | "internal"
      approval_status: "pending" | "approved" | "rejected"
      call_status: "scheduled" | "completed" | "cancelled"
      conversation_member_role: "admin" | "member"
      conversation_type: "channel" | "group" | "direct"
      cost_category:
        | "material"
        | "labor"
        | "equipment"
        | "subcontract"
        | "other"
      cost_status: "pending" | "approved" | "paid"
      document_type: "contract" | "technical" | "report" | "photo" | "other"
      event_type:
        | "meeting"
        | "site_visit"
        | "internal_task"
        | "focus_block"
        | "time_off"
        | "training"
        | "other"
      event_visibility: "private" | "team"
      installment_status: "pending" | "partial" | "paid" | "overdue"
      message_type: "text" | "image" | "pdf" | "file" | "system" | "audio"
      notification_priority: "low" | "normal" | "high" | "critical"
      notification_type:
        | "approval_requested"
        | "approval_responded"
        | "cost_created"
        | "cost_status_changed"
        | "stage_status_changed"
        | "project_status_changed"
        | "message_received"
        | "deadline_approaching"
        | "document_added"
        | "checklist_completed"
        | "system"
      portal_role:
        | "contato_principal"
        | "acompanhante"
        | "aprovador"
        | "observador"
      project_status:
        | "active"
        | "cooling"
        | "risk"
        | "lost"
        | "completed"
        | "paused"
      social_creative_channel: "instagram" | "linkedin" | "both"
      social_creative_priority: "high" | "medium" | "low"
      social_creative_status:
        | "briefing"
        | "production"
        | "waiting_approval"
        | "approved"
        | "ready"
        | "posted"
      stage_status: "pending" | "in_progress" | "completed" | "blocked"
      ticket_status: "open" | "in_progress" | "resolved" | "closed"
      ticket_type:
        | "duvida"
        | "solicitacao"
        | "documento"
        | "ajuste"
        | "acesso_local"
        | "outro"
      ticket_urgency: "normal" | "alta"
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
      app_role: ["client", "internal"],
      approval_status: ["pending", "approved", "rejected"],
      call_status: ["scheduled", "completed", "cancelled"],
      conversation_member_role: ["admin", "member"],
      conversation_type: ["channel", "group", "direct"],
      cost_category: ["material", "labor", "equipment", "subcontract", "other"],
      cost_status: ["pending", "approved", "paid"],
      document_type: ["contract", "technical", "report", "photo", "other"],
      event_type: [
        "meeting",
        "site_visit",
        "internal_task",
        "focus_block",
        "time_off",
        "training",
        "other",
      ],
      event_visibility: ["private", "team"],
      installment_status: ["pending", "partial", "paid", "overdue"],
      message_type: ["text", "image", "pdf", "file", "system", "audio"],
      notification_priority: ["low", "normal", "high", "critical"],
      notification_type: [
        "approval_requested",
        "approval_responded",
        "cost_created",
        "cost_status_changed",
        "stage_status_changed",
        "project_status_changed",
        "message_received",
        "deadline_approaching",
        "document_added",
        "checklist_completed",
        "system",
      ],
      portal_role: [
        "contato_principal",
        "acompanhante",
        "aprovador",
        "observador",
      ],
      project_status: [
        "active",
        "cooling",
        "risk",
        "lost",
        "completed",
        "paused",
      ],
      social_creative_channel: ["instagram", "linkedin", "both"],
      social_creative_priority: ["high", "medium", "low"],
      social_creative_status: [
        "briefing",
        "production",
        "waiting_approval",
        "approved",
        "ready",
        "posted",
      ],
      stage_status: ["pending", "in_progress", "completed", "blocked"],
      ticket_status: ["open", "in_progress", "resolved", "closed"],
      ticket_type: [
        "duvida",
        "solicitacao",
        "documento",
        "ajuste",
        "acesso_local",
        "outro",
      ],
      ticket_urgency: ["normal", "alta"],
    },
  },
} as const
