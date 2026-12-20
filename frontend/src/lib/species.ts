/** The API sends common names only, so the scientific name shown beneath comes from here. */
const SCIENTIFIC_NAMES: Record<string, string> = {
  "Nilgiri Laughingthrush": "Montecincla cachinnans",
  "Malabar Whistling Thrush": "Myophonus horsfieldii",
  "Nilgiri Flycatcher": "Eumyias albicaudatus",
  "White-bellied Shortwing": "Sholicola major",
  "Black-and-orange Flycatcher": "Ficedula nigrorufa",
  "Nilgiri Wood Pigeon": "Columba elphinstonii",
  "Malabar Grey Hornbill": "Ocyceros griseus",
  "Indian Scimitar Babbler": "Pomatorhinus horsfieldii",
  "Nilgiri Tahr": "Nilgiritragus hylocrius",
  "Indian Gaur": "Bos gaurus",
  "Malabar Giant Squirrel": "Ratufa indica",
  Sambar: "Rusa unicolor",
  "Sambar Deer": "Rusa unicolor",
  "Nilgiri Langur": "Semnopithecus johnii",
  "Himalayan Monal": "Lophophorus impejanus",
  // Adaption trained model species
  "Great Hornbill": "Buceros bicornis",
  "Asian Pied Hornbill": "Anthracoceros albirostris",
  "Wreathed Hornbill": "Rhyticeros undulatus",
  "Bengal Tiger": "Panthera tigris tigris",
  "Asian Leopard": "Panthera pardus",
  "Indian Elephant": "Elephas maximus indicus",
  "Indian Peafowl": "Pavo cristatus",
  "Red Junglefowl": "Gallus gallus",
  "Crested Serpent Eagle": "Spilornis cheela",
  "Barking Deer": "Muntiacus muntjak",
  "Asian Wild Dog": "Cuon alpinus",
}

export const scientificName = (species: string): string | undefined => SCIENTIFIC_NAMES[species]

/** What to call an observation. The API uses "Unknown" and "None" when there is no species. */
export const displayName = (species: string) =>
  species === "Unknown" ? "Unknown species" : species === "None" ? "No animal" : species
