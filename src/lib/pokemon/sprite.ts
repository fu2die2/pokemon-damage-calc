/** 公式イラスト（PokeAPI official-artwork / Pokémon.com 図鑑）。 */

export function officialArtworkUrl(dexNo: number) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${dexNo}.png`;
}

export function pokemonComArtworkUrl(dexNo: number) {
  const national = Math.min(Math.max(dexNo, 1), 1025);
  return `https://assets.pokemon.com/assets/cms2/img/pokedex/full/${String(national).padStart(3, "0")}.png`;
}

export type PublicPokemon = {
  id: string;
  slug: string;
  dexNo: number;
  nameJa: string;
  types: string[];
  abilities: string[];
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
  aliases: string[];
  learnset: string[];
  imageUrl: string;
  pokemonComUrl: string;
};

export function toPublicPokemon(p: {
  id: string;
  slug: string;
  dexNo: number;
  nameJa: string;
  types: string[];
  abilities: string[];
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
  aliases: string[];
  learnset?: string[];
  imageUrl: string;
  pokemonComUrl: string;
}): PublicPokemon {
  const imageUrl = p.imageUrl || officialArtworkUrl(p.dexNo);
  const pokemonComUrl = p.pokemonComUrl || pokemonComArtworkUrl(p.dexNo);
  return {
    id: p.id,
    slug: p.slug,
    dexNo: p.dexNo,
    nameJa: p.nameJa,
    types: p.types,
    abilities: p.abilities,
    hp: p.hp,
    atk: p.atk,
    def: p.def,
    spa: p.spa,
    spd: p.spd,
    spe: p.spe,
    aliases: p.aliases,
    learnset: p.learnset ?? [],
    imageUrl,
    pokemonComUrl,
  };
}

export function localSpriteSrc(dexNo?: number | null) {
  if (!dexNo) return undefined;
  return `/api/sprite?id=${dexNo}`;
}
