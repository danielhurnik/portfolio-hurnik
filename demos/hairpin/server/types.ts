export type Drivetrain = "FR" | "FF" | "MR" | "AWD";
export type SegmentKind = "straight" | "sweeper" | "hairpin" | "technical" | "braking" | "chicane";
export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export type UpgradeCategory = "engine" | "turbo" | "tires" | "suspension" | "weight";
export type StatName = "bravery" | "intelligence" | "reflexes" | "consistency" | "stamina";

export type DriverStats = Record<StatName, number>;
export type UpgradeTiers = Record<UpgradeCategory, number>;

export interface Chassis {
  id: string;
  name: string;
  drivetrain: Drivetrain;
  power: number;
  weight: number;
  grip: number;
  handling: number;
  braking: number;
}

/** Index 0 is the stock part, index n is tier n. `cost` is the price to reach a tier. */
export interface UpgradeTable {
  label: string;
  cost: number[];
  power: number[];
  grip: number[];
  handling: number[];
  braking: number[];
  weight_kg: number[];
  lag: number[];
  names: string[];
}

export interface Job {
  id: string;
  name: string;
  flavour: string;
  tier: number;
  seconds: number;
  cash: number;
  xp: number;
  min_level: number;
  drop_chance: number;
  drop_quality: number;
}

export interface Item {
  id: string;
  name: string;
  slot: string;
  rarity: Rarity;
  flavour: string;
  driver: DriverStats;
  power?: number;
  grip?: number;
  handling?: number;
  braking?: number;
  weight_kg?: number;
  base_value: number;
  tradeable: boolean;
}

export interface Livery {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  price_cash: number;
  price_rubies: number;
  starter: boolean;
}

export interface RubyPack {
  id: string;
  name: string;
  rubies: number;
  bonus: number;
  price_usd: string;
}

export interface SegWeights extends DriverStats {
  power: number;
  grip: number;
  handling: number;
  braking: number;
}

export interface Segment {
  name: string;
  kind: SegmentKind;
  base_seconds: number;
  risk: number;
}

export interface Track {
  id: string;
  name: string;
  flavour: string;
  downhill: boolean;
  segments: Segment[];
}

export interface CarStats {
  power: number;
  weight: number;
  power_to_wt: number;
  grip: number;
  handling: number;
  braking: number;
  drivetrain: Drivetrain;
  turbo_lag: number;
}

export interface Build {
  car: CarStats;
  driver: DriverStats;
}

export interface EquipBonus {
  driver: DriverStats;
  power: number;
  grip: number;
  handling: number;
  braking: number;
  weight_kg: number;
}

export interface Drop {
  item_id: string;
  quality: number;
}
