export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type PlayerRow = {
  id: string;
  wallet_address: string;
  username: string | null;
  archetype: string | null;
  level: number;
  exp: number;
  gold: number;
  quc_balance: number;
  health_potion: number;
  mana_potion: number;
  energy: number;
  exp_energy_buffer: number;
  gender: string | null;
  hair_color: string | null;
  outfit_color: string | null;
  hero_skin: string | null;
  battle_pass_owned: boolean;
  created_at: string;
  last_login: string;
};

type PlayerInsert = {
  id?: string;
  wallet_address: string;
  username?: string | null;
  archetype?: string | null;
  level?: number;
  exp?: number;
  gold?: number;
  quc_balance?: number;
  health_potion?: number;
  mana_potion?: number;
  energy?: number;
  exp_energy_buffer?: number;
  gender?: string | null;
  hair_color?: string | null;
  outfit_color?: string | null;
  hero_skin?: string | null;
  battle_pass_owned?: boolean;
  created_at?: string;
  last_login?: string;
};

type PlayerGearRow = {
  id: string;
  player_id: string;
  slot: string;
  gear_level: number;
  updated_at: string;
};

type PlayerGearInsert = {
  id?: string;
  player_id: string;
  slot: string;
  gear_level?: number;
  updated_at?: string;
};

type TokenBurnRow = {
  id: string;
  player_id: string;
  amount_burned: number;
  burn_type: string;
  gear_slot: string | null;
  gear_level: number | null;
  archetype: string | null;
  burned_at: string;
};

export interface Database {
  public: {
    Tables: {
      players: {
        Row: PlayerRow;
        Insert: PlayerInsert;
        Update: Partial<PlayerInsert>;
        Relationships: [];
      };
      player_gears: {
        Row: PlayerGearRow;
        Insert: PlayerGearInsert;
        Update: Partial<PlayerGearInsert>;
        Relationships: [];
      };
      token_burns: {
        Row: TokenBurnRow;
        Insert: {
          id?: string;
          player_id: string;
          amount_burned: number;
          burn_type: string;
          gear_slot?: string | null;
          gear_level?: number | null;
          archetype?: string | null;
          burned_at?: string;
        };
        Update: Partial<{
          id?: string;
          player_id: string;
          amount_burned: number;
          burn_type: string;
          gear_slot?: string | null;
          gear_level?: number | null;
          archetype?: string | null;
          burned_at?: string;
        }>;
        Relationships: [];
      };
      dungeon_progress: {
        Row: {
          id: string;
          player_id: string;
          dungeon_level: number;
          highest_cleared: number;
          total_clears: number;
        };
        Insert: {
          id?: string;
          player_id: string;
          dungeon_level?: number;
          highest_cleared?: number;
          total_clears?: number;
        };
        Update: Partial<{
          id?: string;
          player_id: string;
          dungeon_level?: number;
          highest_cleared?: number;
          total_clears?: number;
        }>;
        Relationships: [];
      };
      dungeon_logs: {
        Row: {
          id: string;
          player_id: string;
          dungeon_level: number;
          cleared: boolean;
          gold_reward: number;
          quc_reward: number;
          gear_level_at_play: number | null;
          played_at: string;
        };
        Insert: {
          id?: string;
          player_id: string;
          dungeon_level: number;
          cleared?: boolean;
          gold_reward?: number;
          quc_reward?: number;
          gear_level_at_play?: number | null;
          played_at?: string;
        };
        Update: Partial<{
          id?: string;
          player_id: string;
          dungeon_level: number;
          cleared?: boolean;
          gold_reward?: number;
          quc_reward?: number;
          gear_level_at_play?: number | null;
          played_at?: string;
        }>;
        Relationships: [];
      };
      hero_skin_payments: {
        Row: {
          id: string;
          player_id: string;
          hero_skin: string;
          amount_usdc: number;
          tx_signature: string;
          payer_wallet: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          player_id: string;
          hero_skin: string;
          amount_usdc: number;
          tx_signature: string;
          payer_wallet: string;
          created_at?: string;
        };
        Update: Partial<{
          id?: string;
          player_id: string;
          hero_skin: string;
          amount_usdc: number;
          tx_signature: string;
          payer_wallet: string;
          created_at?: string;
        }>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_global_burn_total: {
        Args: Record<string, never>;
        Returns: number;
      };
      create_player_with_archetype: {
        Args: {
          p_wallet_address: string;
          p_archetype: string;
          p_gender?: string | null;
          p_hair_color?: string | null;
          p_outfit_color?: string | null;
        };
        Returns: Json;
      };
      upgrade_gear_with_burn: {
        Args: {
          p_player_id: string;
          p_slot: string;
          p_burn_amount: number;
          p_new_level: number;
        };
        Returns: Json;
      };
      change_archetype_with_burn: {
        Args: {
          p_player_id: string;
          p_new_archetype: string;
          p_burn_amount: number;
        };
        Returns: Json;
      };
      purchase_hero_skin: {
        Args: {
          p_player_id: string;
          p_hero_skin: string;
          p_burn_amount: number;
          p_usdc_amount?: number;
          p_tx_signature?: string | null;
          p_payer_wallet?: string | null;
        };
        Returns: Json;
      };
      get_available_dungeons: {
        Args: { p_player_id: string };
        Returns: Json;
      };
      clear_dungeon: {
        Args: { p_player_id: string; p_dungeon_level: number };
        Returns: Json;
      };
      get_player_dungeon_stats: {
        Args: { p_player_id: string };
        Returns: Json;
      };
      start_dungeon: {
        Args: { p_player_id: string; p_dungeon_level: number };
        Returns: Json;
      };
      end_dungeon: {
        Args: {
          p_session_id: string;
          p_player_id: string;
          p_completed: boolean;
          p_session_token: string;
        };
        Returns: Json;
      };
      end_spd_run: {
        Args: {
          p_session_id: string;
          p_player_id: string;
          p_session_token: string;
          p_depth: number;
          p_kills: number;
          p_gold: number;
          p_cleared: boolean;
          p_survival_seconds?: number;
        };
        Returns: Json;
      };
      get_dungeon_status: {
        Args: { p_player_id: string };
        Returns: Json;
      };
      get_player_potion: {
        Args: { p_player_id: string };
        Returns: Json;
      };
      buy_potion_pack: {
        Args: { p_player_id: string; p_potion_type: string };
        Returns: Json;
      };
      get_player_energy_status: {
        Args: { p_player_id: string };
        Returns: Json;
      };
      purchase_battle_pass: {
        Args: {
          p_player_id: string;
          p_usdc_amount?: number;
          p_tx_signature?: string;
          p_payer_wallet?: string;
        };
        Returns: Json;
      };
      confirm_quc_deposit: {
        Args: {
          p_player_id: string;
          p_wallet_address: string;
          p_tx_signature: string;
          p_quc_amount: number;
        };
        Returns: Json;
      };
      request_quc_withdraw: {
        Args: {
          p_player_id: string;
          p_quc_amount: number;
          p_quc_usd_price?: number;
        };
        Returns: Json;
      };
      apply_monster_field_kill: {
        Args: {
          p_player_id: string;
          p_gold: number;
          p_exp: number;
        };
        Returns: Json;
      };
      sync_promo_wallet_perks: {
        Args: { p_player_id: string };
        Returns: Json;
      };
      enroll_leaderboard: {
        Args: { p_player_id: string };
        Returns: Json;
      };
      get_leaderboard_standings: {
        Args: { p_player_id?: string | null };
        Returns: Json;
      };
      player_max_energy: {
        Args: { p_player_id: string };
        Returns: number;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
