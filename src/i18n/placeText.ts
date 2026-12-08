import { createContext, useContext } from 'react';
import { loadPlaceText, type TextLookup } from '@culinerity/core';
import { lookupIn, useTextTable, type TextTableLoader } from './textTable';

export type PlaceTextLoader = TextTableLoader;

/** Where the translations come from. Tests provide their own. */
export const PlaceTextContext = createContext<PlaceTextLoader>(loadPlaceText);

/** The translation of a piece of place English, or undefined when the screen should show the English. */
export type PlaceTextLookup = TextLookup;

/**
 * Translations of the places' own words in the current language. The file is fetched only when `needed`, and never
 * for English. While it loads, or if it cannot be fetched, every lookup is undefined.
 */
export function usePlaceText(needed = true): PlaceTextLookup {
  return lookupIn(useTextTable(useContext(PlaceTextContext), needed));
}
