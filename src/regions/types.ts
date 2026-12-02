/**
 * A country groups the regions a plate can come from. The US uses states
 * (plus DC); other countries can use provinces, or a single region for the
 * whole country, without changing the game code.
 */
export interface Region {
  /** Short code, e.g. "NY". Unique within its country. */
  code: string;
  /** Display name, e.g. "New York". */
  name: string;
  /** Other spellings a player might type. Matched case-insensitively. */
  aliases: string[];
  /** Population (2020 census), used to estimate how many vehicles exist. */
  population: number;
}

export interface Country {
  /** Lowercase ISO-style code, used in plate ids and image paths. */
  code: string;
  name: string;
  /** What to call a region in prompts: "state", "province"... */
  regionNoun: string;
  /** Registered light vehicles per person, for the rarity estimate. */
  vehiclesPerPerson: number;
  regions: Region[];
}
