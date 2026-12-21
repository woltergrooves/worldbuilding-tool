import type { EntryKind, EntryStatus, TextForm } from "./db/schema";

export const KIND_LABEL: Record<EntryKind, string> = {
  people: "People",
  place: "Place",
  faction: "Faction",
  religion: "Religion",
  character: "Character",
  event: "Event",
  language: "Language",
  artifact: "Artifact",
  concept: "Concept",
};

export const KIND_PLURAL: Record<EntryKind, string> = {
  people: "Peoples",
  place: "Places",
  faction: "Factions",
  religion: "Religions",
  character: "Characters",
  event: "Events",
  language: "Languages",
  artifact: "Artifacts",
  concept: "Concepts",
};

export const STATUS_LABEL: Record<EntryStatus, string> = {
  canon: "Canon",
  concept: "Draft",
  apocrypha: "Apocrypha",
};

export const FORM_LABEL: Record<TextForm, string> = {
  chronicle: "Chronicle",
  letter: "Letter",
  sermon: "Sermon",
  folktale: "Folktale",
  pamphlet: "Propaganda pamphlet",
  travelogue: "Travel account",
};
