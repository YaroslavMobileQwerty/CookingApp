// Generated from the development Supabase project's `public` schema (Supabase MCP,
// generate_typescript_types). Regenerate after every migration; the hand edits are dropping
// the Enums and CompositeTypes helpers, which the schema does not use, and `submit_report`'s
// `target_user`, which takes null (the generator does not mark nullable arguments).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      ai_device_usage: {
        Row: {
          bucket: string;
          day: string;
          install_id: string;
          used: number;
        };
        ComputedFields: never;
        Insert: {
          bucket: string;
          day: string;
          install_id: string;
          used?: number;
        };
        Update: {
          bucket?: string;
          day?: string;
          install_id?: string;
          used?: number;
        };
        Relationships: [];
      };
      ai_jobs: {
        Row: {
          created_at: string;
          error: string | null;
          id: string;
          kind: string;
          result: Json | null;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          error?: string | null;
          id?: string;
          kind?: string;
          result?: Json | null;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          error?: string | null;
          id?: string;
          kind?: string;
          result?: Json | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      ai_limits: {
        Row: {
          bucket: string;
          daily: number;
          device_daily: number | null;
          first_day_daily: number;
        };
        ComputedFields: never;
        Insert: {
          bucket: string;
          daily: number;
          device_daily?: number | null;
          first_day_daily: number;
        };
        Update: {
          bucket?: string;
          daily?: number;
          device_daily?: number | null;
          first_day_daily?: number;
        };
        Relationships: [];
      };
      ai_settings: {
        Row: {
          id: boolean;
          provider: string;
          require_subscription: boolean;
        };
        ComputedFields: never;
        Insert: {
          id?: boolean;
          provider?: string;
          require_subscription?: boolean;
        };
        Update: {
          id?: boolean;
          provider?: string;
          require_subscription?: boolean;
        };
        Relationships: [];
      };
      ai_usage: {
        Row: {
          bucket: string;
          day: string;
          used: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bucket: string;
          day: string;
          used?: number;
          user_id: string;
        };
        Update: {
          bucket?: string;
          day?: string;
          used?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'ai_usage_bucket_fkey';
            columns: ['bucket'];
            isOneToOne: false;
            referencedRelation: 'ai_limits';
            referencedColumns: ['bucket'];
          },
        ];
      };
      blocks: {
        Row: {
          blocked_id: string;
          blocker_id: string;
          created_at: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_id: string;
          blocker_id: string;
          created_at?: string;
        };
        Update: {
          blocked_id?: string;
          blocker_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      collection_recipes: {
        Row: {
          added_at: string;
          collection_id: string;
          deleted_at: string | null;
          field_clock: NonNullable<Json>;
          position: number;
          recipe_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          added_at?: string;
          collection_id: string;
          deleted_at?: string | null;
          field_clock?: NonNullable<Json>;
          position?: number;
          recipe_id: string;
          updated_at?: string;
        };
        Update: {
          added_at?: string;
          collection_id?: string;
          deleted_at?: string | null;
          field_clock?: NonNullable<Json>;
          position?: number;
          recipe_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'collection_recipes_collection_id_fkey';
            columns: ['collection_id'];
            isOneToOne: false;
            referencedRelation: 'collections';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'collection_recipes_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      collections: {
        Row: {
          cover: Json | null;
          created_at: string;
          deleted_at: string | null;
          field_clock: NonNullable<Json>;
          id: string;
          name: string;
          position: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cover?: Json | null;
          created_at?: string;
          deleted_at?: string | null;
          field_clock?: NonNullable<Json>;
          id?: string;
          name: string;
          position?: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          cover?: Json | null;
          created_at?: string;
          deleted_at?: string | null;
          field_clock?: NonNullable<Json>;
          id?: string;
          name?: string;
          position?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      comment_likes: {
        Row: { comment_id: string; created_at: string; user_id: string };
        ComputedFields: never;
        Insert: { comment_id: string; created_at?: string; user_id: string };
        Update: { comment_id?: string; created_at?: string; user_id?: string };
        Relationships: [
          {
            foreignKeyName: 'comment_likes_comment_id_fkey';
            columns: ['comment_id'];
            isOneToOne: false;
            referencedRelation: 'comments';
            referencedColumns: ['id'];
          },
        ];
      };
      comments: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          hidden: boolean;
          id: string;
          is_answer: boolean;
          kind: string;
          parent_id: string | null;
          photo_path: string | null;
          recipe_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          body?: string;
          created_at?: string;
          hidden?: boolean;
          id?: string;
          is_answer?: boolean;
          kind: string;
          parent_id?: string | null;
          photo_path?: string | null;
          recipe_id: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          hidden?: boolean;
          id?: string;
          is_answer?: boolean;
          kind?: string;
          parent_id?: string | null;
          photo_path?: string | null;
          recipe_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'comments_parent_id_fkey';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'comments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'comments_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      cooked_photo_likes: {
        Row: { created_at: string; photo_id: string; user_id: string };
        ComputedFields: never;
        Insert: { created_at?: string; photo_id: string; user_id: string };
        Update: { created_at?: string; photo_id?: string; user_id?: string };
        Relationships: [
          {
            foreignKeyName: 'cooked_photo_likes_photo_id_fkey';
            columns: ['photo_id'];
            isOneToOne: false;
            referencedRelation: 'cooked_photos';
            referencedColumns: ['id'];
          },
        ];
      };
      cooked_photos: {
        Row: {
          author_id: string;
          caption: string;
          created_at: string;
          hidden: boolean;
          id: string;
          photo_path: string;
          recipe_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          caption?: string;
          created_at?: string;
          hidden?: boolean;
          id?: string;
          photo_path: string;
          recipe_id: string;
        };
        Update: {
          author_id?: string;
          caption?: string;
          created_at?: string;
          hidden?: boolean;
          id?: string;
          photo_path?: string;
          recipe_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'cooked_photos_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      cooking_history: {
        Row: {
          cooked_at: string;
          created_at: string;
          deleted_at: string | null;
          elapsed_sec: number;
          field_clock: NonNullable<Json>;
          id: string;
          photo: Json | null;
          rating: number | null;
          recipe_id: string;
          servings: number;
          session_id: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cooked_at: string;
          created_at?: string;
          deleted_at?: string | null;
          elapsed_sec: number;
          field_clock?: NonNullable<Json>;
          id: string;
          photo?: Json | null;
          rating?: number | null;
          recipe_id: string;
          servings: number;
          session_id: string;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          cooked_at?: string;
          created_at?: string;
          deleted_at?: string | null;
          elapsed_sec?: number;
          field_clock?: NonNullable<Json>;
          id?: string;
          photo?: Json | null;
          rating?: number | null;
          recipe_id?: string;
          servings?: number;
          session_id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      friend_invites: {
        Row: {
          created_at: string;
          inviter_id: string;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          inviter_id: string;
          token?: string;
        };
        Update: {
          created_at?: string;
          inviter_id?: string;
          token?: string;
        };
        Relationships: [];
      };
      friend_requests: {
        Row: {
          answered_at: string | null;
          created_at: string;
          from_id: string;
          status: string;
          to_id: string;
        };
        ComputedFields: never;
        Insert: {
          answered_at?: string | null;
          created_at?: string;
          from_id: string;
          status?: string;
          to_id: string;
        };
        Update: {
          answered_at?: string | null;
          created_at?: string;
          from_id?: string;
          status?: string;
          to_id?: string;
        };
        Relationships: [];
      };
      notes: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          field_clock: NonNullable<Json>;
          id: string;
          recipe_id: string;
          target_id: string | null;
          target_kind: string;
          text: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          field_clock?: NonNullable<Json>;
          id?: string;
          recipe_id: string;
          target_id?: string | null;
          target_kind: string;
          text: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          field_clock?: NonNullable<Json>;
          id?: string;
          recipe_id?: string;
          target_id?: string | null;
          target_kind?: string;
          text?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notes_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          actor_id: string | null;
          created_at: string;
          id: string;
          kind: string;
          read_at: string | null;
          recipe_id: string | null;
          recipient_id: string;
          target_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          read_at?: string | null;
          recipe_id?: string | null;
          recipient_id: string;
          target_id?: string | null;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          read_at?: string | null;
          recipe_id?: string | null;
          recipient_id?: string;
          target_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      plan_limits: {
        Row: {
          book_recipes: number;
          free_cookings: number;
          id: boolean;
          shopping_recipes: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          book_recipes: number;
          free_cookings: number;
          id?: boolean;
          shopping_recipes: number;
          updated_at?: string;
        };
        Update: {
          book_recipes?: number;
          free_cookings?: number;
          id?: boolean;
          shopping_recipes?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_names: {
        Row: {
          aliases: string[];
          locale: string;
          name: string;
          product_id: string;
        };
        ComputedFields: never;
        Insert: {
          aliases?: string[];
          locale: string;
          name: string;
          product_id: string;
        };
        Update: {
          aliases?: string[];
          locale?: string;
          name?: string;
          product_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_names_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      products: {
        Row: {
          default_unit: string | null;
          department: string;
          id: string;
          tags: string[];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          default_unit?: string | null;
          department: string;
          id: string;
          tags?: string[];
          updated_at?: string;
        };
        Update: {
          default_unit?: string | null;
          department?: string;
          id?: string;
          tags?: string[];
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          bio: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          updated_at?: string;
        };
        Update: {
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          locale: string;
          platform: string;
          token: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          locale?: string;
          platform: string;
          token: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          locale?: string;
          platform?: string;
          token?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      recipe_ingredients: {
        Row: {
          amount: number | null;
          group: string | null;
          id: string;
          name: string;
          optional: boolean;
          position: number;
          product_id: string | null;
          recipe_id: string;
          unit: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount?: number | null;
          group?: string | null;
          id: string;
          name: string;
          optional?: boolean;
          position: number;
          product_id?: string | null;
          recipe_id: string;
          unit: string;
          updated_at?: string;
        };
        Update: {
          amount?: number | null;
          group?: string | null;
          id?: string;
          name?: string;
          optional?: boolean;
          position?: number;
          product_id?: string | null;
          recipe_id?: string;
          unit?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recipe_ingredients_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'recipe_ingredients_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      recipe_snapshots: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          field_clock: NonNullable<Json>;
          original: NonNullable<Json>;
          recipe_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          field_clock?: NonNullable<Json>;
          original: NonNullable<Json>;
          recipe_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          field_clock?: NonNullable<Json>;
          original?: NonNullable<Json>;
          recipe_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recipe_snapshots_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: true;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      recipe_steps: {
        Row: {
          action_label: string | null;
          attention: string;
          depends_on: string[];
          duration_sec: number | null;
          heat: Json | null;
          id: string;
          ingredient_ids: string[];
          photo: Json | null;
          position: number;
          process: string;
          recipe_id: string;
          reminders: Json | null;
          ring_label: string | null;
          text: string;
          timer_label: string | null;
          title: string;
          track_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          action_label?: string | null;
          attention: string;
          depends_on?: string[];
          duration_sec?: number | null;
          heat?: Json | null;
          id: string;
          ingredient_ids?: string[];
          photo?: Json | null;
          position: number;
          process: string;
          recipe_id: string;
          reminders?: Json | null;
          ring_label?: string | null;
          text: string;
          timer_label?: string | null;
          title: string;
          track_id: string;
          updated_at?: string;
        };
        Update: {
          action_label?: string | null;
          attention?: string;
          depends_on?: string[];
          duration_sec?: number | null;
          heat?: Json | null;
          id?: string;
          ingredient_ids?: string[];
          photo?: Json | null;
          position?: number;
          process?: string;
          recipe_id?: string;
          reminders?: Json | null;
          ring_label?: string | null;
          text?: string;
          timer_label?: string | null;
          title?: string;
          track_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recipe_steps_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'recipe_steps_recipe_id_track_id_fkey';
            columns: ['recipe_id', 'track_id'];
            isOneToOne: false;
            referencedRelation: 'recipe_tracks';
            referencedColumns: ['recipe_id', 'id'];
          },
        ];
      };
      recipe_tracks: {
        Row: {
          id: string;
          kind: string;
          label: string;
          position: number;
          recipe_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          id: string;
          kind: string;
          label: string;
          position: number;
          recipe_id: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          kind?: string;
          label?: string;
          position?: number;
          recipe_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recipe_tracks_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      recipe_translations: {
        Row: {
          content: NonNullable<Json>;
          locale: string;
          recipe_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          content: NonNullable<Json>;
          locale: string;
          recipe_id: string;
          updated_at?: string;
        };
        Update: {
          content?: NonNullable<Json>;
          locale?: string;
          recipe_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recipe_translations_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      recipes: {
        Row: {
          author_id: string | null;
          cover_photo: Json | null;
          created_at: string;
          cuisine: string | null;
          deleted_at: string | null;
          description: string;
          difficulty: string | null;
          field_clock: NonNullable<Json>;
          id: string;
          locale: string;
          main_process: string | null;
          moderation: string;
          parallel_timers: number | null;
          servings: number;
          source: NonNullable<Json>;
          tags: string[];
          title: string;
          total_sec: number | null;
          updated_at: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          author_id?: string | null;
          cover_photo?: Json | null;
          created_at?: string;
          cuisine?: string | null;
          deleted_at?: string | null;
          description?: string;
          difficulty?: string | null;
          field_clock?: NonNullable<Json>;
          id?: string;
          locale: string;
          main_process?: string | null;
          moderation?: string;
          parallel_timers?: number | null;
          servings: number;
          source: NonNullable<Json>;
          tags?: string[];
          title: string;
          total_sec?: number | null;
          updated_at?: string;
          visibility?: string;
        };
        Update: {
          author_id?: string | null;
          cover_photo?: Json | null;
          created_at?: string;
          cuisine?: string | null;
          deleted_at?: string | null;
          description?: string;
          difficulty?: string | null;
          field_clock?: NonNullable<Json>;
          id?: string;
          locale?: string;
          main_process?: string | null;
          moderation?: string;
          parallel_timers?: number | null;
          servings?: number;
          source?: NonNullable<Json>;
          tags?: string[];
          title?: string;
          total_sec?: number | null;
          updated_at?: string;
          visibility?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          comment: string;
          created_at: string;
          id: string;
          reason: string;
          reporter_id: string;
          status: string;
          target_id: string;
          target_kind: string;
          target_user_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          comment?: string;
          created_at?: string;
          id?: string;
          reason: string;
          reporter_id: string;
          status?: string;
          target_id: string;
          target_kind: string;
          target_user_id?: string | null;
          updated_at?: string;
        };
        Update: {
          comment?: string;
          created_at?: string;
          id?: string;
          reason?: string;
          reporter_id?: string;
          status?: string;
          target_id?: string;
          target_kind?: string;
          target_user_id?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      saved_recipes: {
        Row: {
          deleted_at: string | null;
          field_clock: NonNullable<Json>;
          recipe_id: string;
          saved_at: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          deleted_at?: string | null;
          field_clock?: NonNullable<Json>;
          recipe_id: string;
          saved_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          deleted_at?: string | null;
          field_clock?: NonNullable<Json>;
          recipe_id?: string;
          saved_at?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'saved_recipes_recipe_id_fkey';
            columns: ['recipe_id'];
            isOneToOne: false;
            referencedRelation: 'recipes';
            referencedColumns: ['id'];
          },
        ];
      };
      shopping_items: {
        Row: {
          amount: number | null;
          checked: boolean;
          created_at: string;
          deleted_at: string | null;
          department: string;
          field_clock: NonNullable<Json>;
          id: string;
          name: string;
          note: string | null;
          product_id: string | null;
          sources: NonNullable<Json>;
          unit: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount?: number | null;
          checked?: boolean;
          created_at?: string;
          deleted_at?: string | null;
          department?: string;
          field_clock?: NonNullable<Json>;
          id: string;
          name: string;
          note?: string | null;
          product_id?: string | null;
          sources?: NonNullable<Json>;
          unit: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          amount?: number | null;
          checked?: boolean;
          created_at?: string;
          deleted_at?: string | null;
          department?: string;
          field_clock?: NonNullable<Json>;
          id?: string;
          name?: string;
          note?: string | null;
          product_id?: string | null;
          sources?: NonNullable<Json>;
          unit?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'shopping_items_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
        ];
      };
      subscription_offers: {
        Row: {
          id: string;
          kind: string;
          plan: string;
          used_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          kind: string;
          plan: string;
          used_at?: string;
          user_id?: string;
        };
        Update: {
          id?: string;
          kind?: string;
          plan?: string;
          used_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          active_until: string | null;
          first_paid_at: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          active_until?: string | null;
          first_paid_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          active_until?: string | null;
          first_paid_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_preferences: {
        Row: {
          allergens: string[];
          avoided: string[];
          burners: number;
          cuisines: string[];
          diet: string[];
          equipment: string[];
          new_recipe_visibility: string;
          notify_comments: boolean;
          notify_friends: boolean;
          units: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          allergens?: string[];
          avoided?: string[];
          burners?: number;
          cuisines?: string[];
          diet?: string[];
          equipment?: string[];
          new_recipe_visibility?: string;
          notify_comments?: boolean;
          notify_friends?: boolean;
          units?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          allergens?: string[];
          avoided?: string[];
          burners?: number;
          cuisines?: string[];
          diet?: string[];
          equipment?: string[];
          new_recipe_visibility?: string;
          notify_comments?: boolean;
          notify_friends?: boolean;
          units?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      moderation_queue: {
        Row: {
          comments: string[] | null;
          first_reported_at: string | null;
          last_reported_at: string | null;
          open_reports: number | null;
          reasons: string[] | null;
          recipe_moderation: string | null;
          recipe_title: string | null;
          target_id: string | null;
          target_kind: string | null;
          target_user_id: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      product_queue: {
        Row: {
          last_used_at: string | null;
          locale: string | null;
          name: string | null;
          recipes_count: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      accept_friend_invite: {
        Args: { invite_token: string };
        Returns: {
          inviter_id: string;
          relation: string;
        }[];
      };
      answer_friend_request: {
        Args: { accept: boolean; requester: string };
        Returns: string;
      };
      can_read_recipe: { Args: { target: string }; Returns: boolean };
      cancel_friend_request: { Args: { target: string }; Returns: undefined };
      comment_counts: {
        Args: { target_recipe: string };
        Returns: { comments: number; questions: number }[];
      };
      consume_ai_action: {
        Args: { target_bucket: string; target_user: string };
        Returns: Json;
      };
      consume_ai_device: {
        Args: { target_bucket: string; target_install: string };
        Returns: Json;
      };
      create_friend_invite: { Args: Record<PropertyKey, never>; Returns: string };
      forget_push_token: { Args: { device_token: string }; Returns: undefined };
      friend_relation: { Args: { other: string }; Returns: string };
      friends_feed: {
        Args: { page_size?: number };
        Returns: {
          caption: string;
          created_at: string;
          friend_avatar: string;
          friend_id: string;
          friend_name: string;
          photo_id: string;
          photo_path: string;
          recipe_id: string;
          recipe_title: string;
        }[];
      };
      get_profile: {
        Args: { target: string };
        Returns: {
          avatar_path: string;
          bio: string;
          display_name: string;
          friends_count: number;
          id: string;
          recipes_count: number;
          relation: string;
        }[];
      };
      is_recipe_author: { Args: { target: string }; Returns: boolean };
      list_blocked: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_path: string;
          blocked_at: string;
          display_name: string;
          id: string;
          reported_recipe_title: string;
        }[];
      };
      list_comments: {
        Args: {
          before_at?: string;
          comment_kind: string;
          page_size?: number;
          target_recipe: string;
        };
        Returns: {
          author_avatar: string;
          author_id: string;
          author_name: string;
          body: string;
          created_at: string;
          has_answer: boolean;
          id: string;
          is_liked: boolean;
          kind: string;
          likes_count: number;
          photo_path: string;
          replies_count: number;
        }[];
      };
      list_cooked_photos: {
        Args: {
          before_at?: string;
          page_size?: number;
          target_author?: string;
          target_recipe?: string;
        };
        Returns: {
          author_avatar: string;
          author_id: string;
          author_name: string;
          caption: string;
          created_at: string;
          id: string;
          is_liked: boolean;
          likes_count: number;
          photo_path: string;
          recipe_id: string;
        }[];
      };
      list_friends: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_path: string;
          display_name: string;
          id: string;
          relation: string;
          since: string;
        }[];
      };
      list_replies: {
        Args: { thread: string };
        Returns: {
          author_avatar: string;
          author_id: string;
          author_name: string;
          body: string;
          created_at: string;
          id: string;
          is_answer: boolean;
          is_liked: boolean;
          likes_count: number;
          photo_path: string;
        }[];
      };
      mark_notifications_read: { Args: { ids?: string[] }; Returns: number };
      mark_question_answer: { Args: { marked: boolean; target: string }; Returns: undefined };
      owns_collection: { Args: { target: string }; Returns: boolean };
      post_comment: {
        Args: {
          comment_body: string;
          comment_kind: string;
          comment_photo?: string;
          reply_to?: string;
          target_recipe: string;
        };
        Returns: string;
      };
      post_cooked_photo: {
        Args: { photo: string; photo_caption: string; target_recipe: string };
        Returns: string;
      };
      record_subscription_event: {
        Args: {
          kind: string;
          paid_at: string;
          target_user: string;
          until: string;
        };
        Returns: undefined;
      };
      register_push_token: {
        Args: {
          device_locale?: string;
          device_platform: string;
          device_token: string;
        };
        Returns: undefined;
      };
      release_ai_action: {
        Args: { target_bucket: string; target_user: string };
        Returns: undefined;
      };
      release_ai_device: {
        Args: { target_bucket: string; target_install: string };
        Returns: undefined;
      };
      remove_friend: { Args: { other: string }; Returns: undefined };
      replace_recipe_parts: {
        Args: { ingredients: Json; steps: Json; target: string; tracks: Json };
        Returns: undefined;
      };
      resolve_reports: {
        Args: { decision: string; kind: string; target: string };
        Returns: number;
      };
      search_people: {
        Args: { search_query: string };
        Returns: {
          avatar_path: string;
          display_name: string;
          id: string;
          relation: string;
        }[];
      };
      search_recipes: {
        Args: {
          filters?: Json;
          page_index?: number;
          reader_locale: string;
          search_query: string;
        };
        Returns: {
          author_id: string;
          author_name: string;
          cover_photo: Json;
          id: string;
          is_translated: boolean;
          locale: string;
          main_process: string;
          parallel_timers: number;
          title: string;
          total_count: number;
          total_sec: number;
        }[];
      };
      send_friend_request: { Args: { target: string }; Returns: string };
      set_comment_like: { Args: { liked: boolean; target: string }; Returns: number };
      set_cooked_photo_like: { Args: { liked: boolean; target: string }; Returns: number };
      set_recipe_moderation: {
        Args: { seen_updated_at: string; target: string; verdict: string };
        Returns: string;
      };
      submit_report: {
        Args: {
          kind: string;
          report_comment: string;
          report_reason: string;
          target: string;
          target_user: string | null;
        };
        Returns: string;
      };
      suggest_recipe_titles: {
        Args: { reader_locale: string; typed: string };
        Returns: {
          title: string;
        }[];
      };
      today_suggestion_pool: {
        Args: { filters?: Json; reader_locale: string };
        Returns: {
          cover_photo: Json;
          cuisine: string;
          id: string;
          main_process: string;
          parallel_timers: number;
          tags: string[];
          title: string;
          total_sec: number;
        }[];
      };
      transfer_subscription: {
        Args: { from_user: string; to_user: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;
