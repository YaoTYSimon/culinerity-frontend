import { createContext, useContext } from 'react';
import { createMapDataSource, type MapDataSource } from './mapDataSource';

/** Defaults to same-origin static files; tests wrap a view in `MapDataContext.Provider` to inject a fake. */
export const MapDataContext = createContext<MapDataSource>(createMapDataSource());

export const useMapDataSource = (): MapDataSource => useContext(MapDataContext);
