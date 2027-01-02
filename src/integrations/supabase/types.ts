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
      audio_calls: {
        Row: {
          answer: string | null
          caller_id: string
          created_at: string
          id: string
          offer: string
          recipient_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          caller_id: string
          created_at?: string
          id?: string
          offer: string
          recipient_id: string
          status?: string
        }
        Update: {
          answer?: string | null
          caller_id?: string
          created_at?: string
          id?: string
          offer?: string
          recipient_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "audio_calls_caller_id_fkey"
            columns: ["caller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audio_calls_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_accounts: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_preferences: {
        Row: {
          background: string
          image_path: string | null
          other_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          background?: string
          image_path?: string | null
          other_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          background?: string
          image_path?: string | null
          other_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_preferences_other_id_fkey"
            columns: ["other_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          author_id: string
          content: string
          created_at: string
          id: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          content: string
          created_at?: string
          id?: string
          post_id: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
      communities: {
        Row: {
          banner_path: string | null
          created_at: string
          description: string
          game: string | null
          id: string
          kind: string
          logo_path: string | null
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          banner_path?: string | null
          created_at?: string
          description?: string
          game?: string | null
          id?: string
          kind?: string
          logo_path?: string | null
          name: string
          owner_id: string
        }
        Update: {
          banner_path?: string | null
          created_at?: string
          description?: string
          game?: string | null
          id?: string
          kind?: string
          logo_path?: string | null
          name?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "communities_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_channels: {
        Row: {
          background: string
          background_path: string | null
          community_id: string
          created_at: string
          id: string
          locked: boolean
          name: string
          write_role_ids: string[]
        }
        ComputedFields: never
        Insert: {
          background?: string
          background_path?: string | null
          community_id: string
          created_at?: string
          id?: string
          locked?: boolean
          name: string
          write_role_ids?: string[]
        }
        Update: {
          background?: string
          background_path?: string | null
          community_id?: string
          created_at?: string
          id?: string
          locked?: boolean
          name?: string
          write_role_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "community_channels_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      community_member_roles: {
        Row: {
          community_id: string
          created_at: string
          role_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          role_id: string
          user_id: string
        }
        Update: {
          community_id?: string
          created_at?: string
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_member_roles_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_member_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "community_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_member_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_members: {
        Row: {
          community_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          community_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_members_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_messages: {
        Row: {
          channel_id: string | null
          community_id: string
          content: string
          created_at: string
          id: string
          sender_id: string
          sticker_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel_id?: string | null
          community_id: string
          content: string
          created_at?: string
          id?: string
          sender_id: string
          sticker_id?: string | null
        }
        Update: {
          channel_id?: string | null
          community_id?: string
          content?: string
          created_at?: string
          id?: string
          sender_id?: string
          sticker_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "community_messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "community_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_messages_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_messages_sticker_id_fkey"
            columns: ["sticker_id"]
            isOneToOne: false
            referencedRelation: "community_stickers"
            referencedColumns: ["id"]
          },
        ]
      }
      community_roles: {
        Row: {
          color: string
          community_id: string
          created_at: string
          id: string
          manage_channels: boolean
          manage_community: boolean
          manage_messages: boolean
          manage_stickers: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          community_id: string
          created_at?: string
          id?: string
          manage_channels?: boolean
          manage_community?: boolean
          manage_messages?: boolean
          manage_stickers?: boolean
          name: string
        }
        Update: {
          color?: string
          community_id?: string
          created_at?: string
          id?: string
          manage_channels?: boolean
          manage_community?: boolean
          manage_messages?: boolean
          manage_stickers?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_roles_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      community_stickers: {
        Row: {
          community_id: string
          created_at: string
          created_by: string
          id: string
          image_path: string
          name: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          created_by: string
          id?: string
          image_path: string
          name: string
        }
        Update: {
          community_id?: string
          created_at?: string
          created_by?: string
          id?: string
          image_path?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_stickers_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_stickers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_voice_members: {
        Row: {
          community_id: string
          joined_at: string
          seen_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          joined_at?: string
          seen_at?: string
          user_id: string
        }
        Update: {
          community_id?: string
          joined_at?: string
          seen_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_voice_members_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_voice_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_voice_signals: {
        Row: {
          community_id: string
          created_at: string
          from_id: string
          id: string
          kind: string
          sdp: string
          to_id: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          from_id: string
          id?: string
          kind: string
          sdp: string
          to_id: string
        }
        Update: {
          community_id?: string
          created_at?: string
          from_id?: string
          id?: string
          kind?: string
          sdp?: string
          to_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_voice_signals_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_voice_signals_from_id_fkey"
            columns: ["from_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_voice_signals_to_id_fkey"
            columns: ["to_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_redemptions: {
        Row: {
          code: string
          created_at: string
          jetons: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          jetons: number
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          jetons?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_code_fkey"
            columns: ["code"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "coupon_redemptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          expires_at: string | null
          jetons: number
          max_uses: number | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at?: string | null
          jetons: number
          max_uses?: number | null
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string | null
          jetons?: number
          max_uses?: number | null
        }
        Relationships: []
      }
      daily_jeton_claims: {
        Row: {
          last_claim_at: string
          total_claimed: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_claim_at: string
          total_claimed?: number
          user_id: string
        }
        Update: {
          last_claim_at?: string
          total_claimed?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_jeton_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      decoration_purchases: {
        Row: {
          created_at: string
          decoration: number
          price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decoration: number
          price: number
          user_id: string
        }
        Update: {
          created_at?: string
          decoration?: number
          price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "decoration_purchases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_participants: {
        Row: {
          created_at: string
          event_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_participants_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          community_id: string | null
          created_at: string
          description: string
          game: string | null
          id: string
          kind: string
          max_players: number | null
          owner_id: string
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          community_id?: string | null
          created_at?: string
          description?: string
          game?: string | null
          id?: string
          kind: string
          max_players?: number | null
          owner_id: string
          starts_at: string
          title: string
        }
        Update: {
          community_id?: string | null
          created_at?: string
          description?: string
          game?: string | null
          id?: string
          kind?: string
          max_players?: number | null
          owner_id?: string
          starts_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      frame_purchases: {
        Row: {
          created_at: string
          frame: number
          price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          frame: number
          price: number
          user_id: string
        }
        Update: {
          created_at?: string
          frame?: number
          price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "frame_purchases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_accounts: {
        Row: {
          game: string
          game_name: string
          game_uid: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          game: string
          game_name?: string
          game_uid?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          game?: string
          game_name?: string
          game_uid?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_chat_messages: {
        Row: {
          content: string
          created_at: string
          game: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          game: string
          id?: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          game?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_chat_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_room_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          image_path: string | null
          room_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          image_path?: string | null
          room_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          image_path?: string | null
          room_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_room_messages_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_room_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_room_moderators: {
        Row: {
          created_at: string
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          room_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_room_moderators_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_room_moderators_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_room_scores: {
        Row: {
          game: string
          points: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          game: string
          points?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          game?: string
          points?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_room_scores_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_room_signals: {
        Row: {
          created_at: string
          from_id: string
          id: string
          kind: string
          room_id: string
          sdp: string
          to_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_id: string
          id?: string
          kind: string
          room_id: string
          sdp: string
          to_id: string
        }
        Update: {
          created_at?: string
          from_id?: string
          id?: string
          kind?: string
          room_id?: string
          sdp?: string
          to_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_room_signals_from_id_fkey"
            columns: ["from_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_room_signals_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_room_signals_to_id_fkey"
            columns: ["to_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_room_speakers: {
        Row: {
          joined_at: string
          room_id: string
          seen_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          room_id: string
          seen_at?: string
          user_id: string
        }
        Update: {
          joined_at?: string
          room_id?: string
          seen_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_room_speakers_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_room_speakers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_room_visits: {
        Row: {
          created_at: string
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          room_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_room_visits_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_room_visits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      game_rooms: {
        Row: {
          background: string
          background_path: string | null
          created_at: string
          expires_at: string
          game: string
          gamertag: string | null
          host_id: string
          id: string
          popularity: number
          poster_path: string | null
          target: string
          title: string
          visitors: number
        }
        ComputedFields: never
        Insert: {
          background?: string
          background_path?: string | null
          created_at?: string
          expires_at?: string
          game: string
          gamertag?: string | null
          host_id: string
          id?: string
          popularity?: number
          poster_path?: string | null
          target: string
          title: string
          visitors?: number
        }
        Update: {
          background?: string
          background_path?: string | null
          created_at?: string
          expires_at?: string
          game?: string
          gamertag?: string | null
          host_id?: string
          id?: string
          popularity?: number
          poster_path?: string | null
          target?: string
          title?: string
          visitors?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_rooms_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      games: {
        Row: {
          created_at: string
          created_by: string | null
          icon_path: string | null
          label: string
          package_name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          icon_path?: string | null
          label: string
          package_name: string
          slug: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          icon_path?: string | null
          label?: string
          package_name?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "games_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      item_purchases: {
        Row: {
          created_at: string
          item: number
          kind: string
          price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          item: number
          kind: string
          price: number
          user_id: string
        }
        Update: {
          created_at?: string
          item?: number
          kind?: string
          price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_purchases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      jeton_gifts: {
        Row: {
          amount: number
          created_at: string
          id: string
          recipient_id: string
          room_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          recipient_id: string
          room_id?: string | null
          sender_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          recipient_id?: string
          room_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jeton_gifts_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jeton_gifts_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jeton_gifts_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      jeton_grants: {
        Row: {
          amount: number
          created_at: string
          id: string
          note: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          note?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          note?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jeton_grants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      level_gift_claims: {
        Row: {
          created_at: string
          level: number
          reward: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          level: number
          reward?: number
          user_id: string
        }
        Update: {
          created_at?: string
          level?: number
          reward?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "level_gift_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lfg_posts: {
        Row: {
          author_id: string
          created_at: string
          description: string
          game: string
          id: string
          is_open: boolean
          mic_required: boolean
          platform: string | null
          play_time: string | null
          skill_level: string | null
          slots: number
          title: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string
          description?: string
          game: string
          id?: string
          is_open?: boolean
          mic_required?: boolean
          platform?: string | null
          play_time?: string | null
          skill_level?: string | null
          slots?: number
          title: string
        }
        Update: {
          author_id?: string
          created_at?: string
          description?: string
          game?: string
          id?: string
          is_open?: boolean
          mic_required?: boolean
          platform?: string | null
          play_time?: string | null
          skill_level?: string | null
          slots?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "lfg_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      live_streams: {
        Row: {
          expires_at: string
          platform: string
          target: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string
          platform: string
          target: string
          title: string
          user_id: string
        }
        Update: {
          expires_at?: string
          platform?: string
          target?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_streams_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          community_message_id: string | null
          created_at: string
          dm_id: string | null
          emoji: string
          game_message_id: string | null
          id: string
          room_message_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_message_id?: string | null
          created_at?: string
          dm_id?: string | null
          emoji: string
          game_message_id?: string | null
          id?: string
          room_message_id?: string | null
          user_id: string
        }
        Update: {
          community_message_id?: string | null
          created_at?: string
          dm_id?: string | null
          emoji?: string
          game_message_id?: string | null
          id?: string
          room_message_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_community_message_id_fkey"
            columns: ["community_message_id"]
            isOneToOne: false
            referencedRelation: "community_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_dm_id_fkey"
            columns: ["dm_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_game_message_id_fkey"
            columns: ["game_message_id"]
            isOneToOne: false
            referencedRelation: "game_chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_room_message_id_fkey"
            columns: ["room_message_id"]
            isOneToOne: false
            referencedRelation: "game_room_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          image_path: string | null
          read_at: string | null
          recipient_id: string
          sender_id: string
          sticker_id: number | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          image_path?: string | null
          read_at?: string | null
          recipient_id: string
          sender_id: string
          sticker_id?: number | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          image_path?: string | null
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
          sticker_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nft_mints: {
        Row: {
          created_at: string
          id: string
          price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          price: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nft_mints_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nft_sales: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          nft_id: string | null
          nft_name: string
          price: number
          seller_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          nft_id?: string | null
          nft_name: string
          price: number
          seller_id: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          nft_id?: string | null
          nft_name?: string
          price?: number
          seller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nft_sales_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nft_sales_nft_id_fkey"
            columns: ["nft_id"]
            isOneToOne: false
            referencedRelation: "nfts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nft_sales_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nfts: {
        Row: {
          created_at: string
          creator_id: string | null
          description: string
          id: string
          image_path: string
          name: string
          owner_id: string
          price: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_id?: string | null
          description?: string
          id?: string
          image_path: string
          name: string
          owner_id: string
          price?: number | null
        }
        Update: {
          created_at?: string
          creator_id?: string | null
          description?: string
          id?: string
          image_path?: string
          name?: string
          owner_id?: string
          price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "nfts_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nfts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_settings: {
        Row: {
          locale: string | null
          message_alerts: boolean
          message_sound: boolean
          notifications_seen_at: string | null
          theme: string
          ui_scale: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          locale?: string | null
          message_alerts?: boolean
          message_sound?: boolean
          notifications_seen_at?: string | null
          theme?: string
          ui_scale?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          locale?: string | null
          message_alerts?: boolean
          message_sound?: boolean
          notifications_seen_at?: string | null
          theme?: string
          ui_scale?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_purchases: {
        Row: {
          created_at: string
          pet: number
          price: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          pet: number
          price: number
          user_id: string
        }
        Update: {
          created_at?: string
          pet?: number
          price?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_purchases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_poll_votes: {
        Row: {
          choice: number
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          choice: number
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          choice?: number
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_poll_votes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_poll_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          community_id: string | null
          content: string
          created_at: string
          file_name: string | null
          file_path: string | null
          file_size: number | null
          game: string | null
          id: string
          image_url: string | null
          image_urls: string[]
          kind: string
          poll_options: string[]
          title: string | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          community_id?: string | null
          content?: string
          created_at?: string
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          game?: string | null
          id?: string
          image_url?: string | null
          image_urls?: string[]
          kind?: string
          poll_options?: string[]
          title?: string | null
          video_url?: string | null
        }
        Update: {
          author_id?: string
          community_id?: string | null
          content?: string
          created_at?: string
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          game?: string | null
          id?: string
          image_url?: string | null
          image_urls?: string[]
          kind?: string
          poll_options?: string[]
          title?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_alerts: {
        Row: {
          created_at: string
          target_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          target_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          target_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_alerts_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_alerts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_photos: {
        Row: {
          created_at: string
          id: string
          path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          path: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_photos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_relations: {
        Row: {
          created_at: string
          kind: string
          other_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kind: string
          other_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          kind?: string
          other_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_relations_other_id_fkey"
            columns: ["other_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_relations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          about_background_url: string | null
          avatar_frame: number | null
          avatar_url: string | null
          best_friend_id: string | null
          bio: string
          chat_bubble: number | null
          cover_url: string | null
          created_at: string
          devices: string[]
          display_name: string
          favorite_games: string[]
          id: string
          is_guest: boolean
          last_seen_at: string | null
          hide_activity: boolean
          hide_profile_game: boolean
          hide_read_receipts: boolean
          hide_last_played_game: boolean
          activity_visibility: "followers" | "everyone" | "nobody"
          onboarded: boolean
          platform: string | null
          profile_badge: number | null
          profile_decoration: number | null
          profile_pet: number | null
          social_links: NonNullable<Json>
          username: string
        }
        ComputedFields: never
        Insert: {
          about_background_url?: string | null
          avatar_frame?: number | null
          avatar_url?: string | null
          best_friend_id?: string | null
          bio?: string
          chat_bubble?: number | null
          cover_url?: string | null
          created_at?: string
          devices?: string[]
          display_name?: string
          favorite_games?: string[]
          id: string
          is_guest?: boolean
          last_seen_at?: string | null
          hide_activity?: boolean
          hide_profile_game?: boolean
          hide_read_receipts?: boolean
          hide_last_played_game?: boolean
          activity_visibility?: "followers" | "everyone" | "nobody"
          onboarded?: boolean
          platform?: string | null
          profile_badge?: number | null
          profile_decoration?: number | null
          profile_pet?: number | null
          social_links?: NonNullable<Json>
          username: string
        }
        Update: {
          about_background_url?: string | null
          avatar_frame?: number | null
          avatar_url?: string | null
          best_friend_id?: string | null
          bio?: string
          chat_bubble?: number | null
          cover_url?: string | null
          created_at?: string
          devices?: string[]
          display_name?: string
          favorite_games?: string[]
          id?: string
          is_guest?: boolean
          last_seen_at?: string | null
          hide_activity?: boolean
          hide_profile_game?: boolean
          hide_read_receipts?: boolean
          hide_last_played_game?: boolean
          activity_visibility?: "followers" | "everyone" | "nobody"
          onboarded?: boolean
          platform?: string | null
          profile_badge?: number | null
          profile_decoration?: number | null
          profile_pet?: number | null
          social_links?: NonNullable<Json>
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_best_friend_id_fkey"
            columns: ["best_friend_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          created_at: string
          invitee_id: string
          invitee_reward: number
          inviter_id: string
          inviter_reward: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          invitee_id: string
          invitee_reward?: number
          inviter_id: string
          inviter_reward?: number
        }
        Update: {
          created_at?: string
          invitee_id?: string
          invitee_reward?: number
          inviter_id?: string
          inviter_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "referrals_invitee_id_fkey"
            columns: ["invitee_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_inviter_id_fkey"
            columns: ["inviter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_bans: {
        Row: {
          banned_by: string | null
          created_at: string
          until: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banned_by?: string | null
          created_at?: string
          until?: string | null
          user_id: string
        }
        Update: {
          banned_by?: string | null
          created_at?: string
          until?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_bans_banned_by_fkey"
            columns: ["banned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_bans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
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
      admin_set_ban: {
        Args: { _banned: boolean; _hours?: number; _user: string }
        Returns: undefined
      }
      admin_set_verified: {
        Args: { _user: string; _verified: boolean }
        Returns: undefined
      }
      banned_accounts: {
        Args: Record<PropertyKey, never>
        Returns: {
          kind: string
          user_id: string
        }[]
      }
      blocked_with: { Args: { _other: string }; Returns: boolean }
      buy_decoration: { Args: { _decoration: number }; Returns: number }
      buy_frame: { Args: { _frame: number }; Returns: number }
      buy_item: { Args: { _item: number; _kind: string }; Returns: number }
      buy_nft: { Args: { _nft: string }; Returns: number }
      buy_pet: { Args: { _pet: number }; Returns: number }
      claim_daily_jetons: {
        Args: Record<PropertyKey, never>
        Returns: {
          balance: number
          claimed: boolean
          next_claim_at: string
          reward: number
        }[]
      }
      claim_referral: { Args: { _username: string }; Returns: number }
      community_can: {
        Args: { _community: string; _perm: string }
        Returns: boolean
      }
      community_stats: {
        Args: { _community: string }
        Returns: {
          members: number
          posts: number
        }[]
      }
      create_nft: {
        Args: { _description: string; _image_path: string; _name: string }
        Returns: string
      }
      daily_jeton_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          last_claim_at: string
          next_claim_at: string
          reward: number
        }[]
      }
      frame_price: { Args: { _frame: number }; Returns: number }
      game_leaderboard: {
        Args: { _game: string; _limit: number }
        Returns: {
          avatar_frame: number
          avatar_url: string
          display_name: string
          id: string
          points: number
          username: string
        }[]
      }
      gift_jetons: {
        Args: { _amount: number; _recipient: string }
        Returns: number
      }
      gift_room: { Args: { _amount: number; _room: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_banned: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_builtin_game: { Args: { _game: string }; Returns: boolean }
      is_guest: { Args: Record<PropertyKey, never>; Returns: boolean }
      item_price: { Args: { _item: number; _kind: string }; Returns: number }
      jeton_balance: { Args: Record<PropertyKey, never>; Returns: number }
      leaderboard: {
        Args: { _limit?: number }
        Returns: {
          avatar_frame: number
          avatar_url: string
          display_name: string
          id: string
          username: string
          xp: number
        }[]
      }
      my_moderated_room_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      open_level_gift: { Args: { _level: number }; Returns: number }
      profile_communities: {
        Args: { _profile: string }
        Returns: {
          banner_path: string
          game: string
          id: string
          is_owner: boolean
          kind: string
          logo_path: string
          name: string
        }[]
      }
      profile_supporters: {
        Args: { _limit?: number; _profile: string }
        Returns: {
          avatar_frame: number
          avatar_url: string
          display_name: string
          id: string
          total: number
          username: string
        }[]
      }
      profile_xp: { Args: { _id: string }; Returns: number }
      redeem_coupon: { Args: { _code: string }; Returns: number }
      register_detected_game: {
        Args: { _icon_path: string; _label: string; _package_name: string }
        Returns: string
      }
      set_nft_price: {
        Args: { _nft: string; _price: number }
        Returns: undefined
      }
      user_community_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      username_available: { Args: { _username: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "verified"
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
    Enums: {
      app_role: ["admin", "verified"],
    },
  },
} as const
