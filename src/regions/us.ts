import type { Country, Region } from "./types";

// [code, name, 2020 census population, aliases]
const ROWS: [string, string, number, string[]][] = [
  ["AL", "Alabama", 5024279, ["ala"]],
  ["AK", "Alaska", 733391, []],
  ["AZ", "Arizona", 7151502, ["ariz"]],
  ["AR", "Arkansas", 3011524, ["ark"]],
  ["CA", "California", 39538223, ["calif", "cali"]],
  ["CO", "Colorado", 5773714, ["colo"]],
  ["CT", "Connecticut", 3605944, ["conn"]],
  ["DE", "Delaware", 989948, ["del"]],
  ["DC", "District of Columbia", 689545, ["washington dc", "washington d.c.", "d.c.", "dc", "washington, d.c."]],
  ["FL", "Florida", 21538187, ["fla"]],
  ["GA", "Georgia", 10711908, []],
  ["HI", "Hawaii", 1455271, ["hawai'i", "hawaiʻi"]],
  ["ID", "Idaho", 1839106, []],
  ["IL", "Illinois", 12812508, ["ill"]],
  ["IN", "Indiana", 6785528, ["ind"]],
  ["IA", "Iowa", 3190369, []],
  ["KS", "Kansas", 2937880, ["kan"]],
  ["KY", "Kentucky", 4505836, []],
  ["LA", "Louisiana", 4657757, []],
  ["ME", "Maine", 1362359, []],
  ["MD", "Maryland", 6177224, []],
  ["MA", "Massachusetts", 7029917, ["mass"]],
  ["MI", "Michigan", 10077331, ["mich"]],
  ["MN", "Minnesota", 5706494, ["minn"]],
  ["MS", "Mississippi", 2961279, ["miss"]],
  ["MO", "Missouri", 6154913, []],
  ["MT", "Montana", 1084225, ["mont"]],
  ["NE", "Nebraska", 1961504, ["neb"]],
  ["NV", "Nevada", 3104614, ["nev"]],
  ["NH", "New Hampshire", 1377529, []],
  ["NJ", "New Jersey", 9288994, ["jersey"]],
  ["NM", "New Mexico", 2117522, []],
  ["NY", "New York", 20201249, []],
  ["NC", "North Carolina", 10439388, []],
  ["ND", "North Dakota", 779094, []],
  ["OH", "Ohio", 11799448, []],
  ["OK", "Oklahoma", 3959353, ["okla"]],
  ["OR", "Oregon", 4237256, ["ore"]],
  ["PA", "Pennsylvania", 13002700, ["penn"]],
  ["RI", "Rhode Island", 1097379, []],
  ["SC", "South Carolina", 5118425, []],
  ["SD", "South Dakota", 886667, []],
  ["TN", "Tennessee", 6910840, ["tenn"]],
  ["TX", "Texas", 29145505, ["tex"]],
  ["UT", "Utah", 3271616, []],
  ["VT", "Vermont", 643077, []],
  ["VA", "Virginia", 8631393, []],
  ["WA", "Washington", 7705281, ["washington state"]],
  ["WV", "West Virginia", 1793716, []],
  ["WI", "Wisconsin", 5893718, ["wis", "wisc"]],
  ["WY", "Wyoming", 576851, ["wyo"]]
];

const regions: Region[] = ROWS.map(([code, name, population, aliases]) => ({
  code,
  name,
  population,
  aliases
}));

export const US: Country = {
  code: "us",
  name: "United States",
  regionNoun: "state",
  // Roughly 280M light vehicles for 331M people.
  vehiclesPerPerson: 0.85,
  regions
};
