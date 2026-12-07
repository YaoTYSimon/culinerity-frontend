export interface DataLicence {
  id: string;
  label: string;
  text: string;
  url: string;
}

/**
 * Credits for the bulk places list. Overture-only: no OpenStreetMap, and Foursquare-derived records are left out.
 * The City of Melbourne CLUE register and the liquor licence register are separate, labelled tiers that may be out of date.
 */
export function buildDataLicences(overtureRelease: string | null): DataLicence[] {
  const release = overtureRelease ? `release ${overtureRelease}` : 'The release is named here when the places list is added';
  return [
    {
      id: 'overture',
      label: 'Overture Maps places',
      text: `Places in the "Not checked by us" list come from Overture Maps Foundation, overturemaps.org (${release}). We filter them but do not check them one by one.`,
      url: 'https://docs.overturemaps.org/guides/places/',
    },
    {
      id: 'cdla-permissive-2.0',
      label: 'CDLA-Permissive-2.0',
      text: 'The Overture places data comes from contributors (Meta, Microsoft, Uberall and others) and is shared under the Community Data License Agreement, Permissive, Version 2.0, with the text available at this link. A small part comes from AllThePlaces under CC0 1.0 (public domain, no credit needed).',
      url: 'https://cdla.dev/permissive-2-0/',
    },
    {
      id: 'vicmap-lga',
      label: 'Map outline',
      text: 'Vicmap Admin, Local Government Area Boundaries (aligned to Topo), State of Victoria (Department of Transport and Planning), CC BY 4.0. Simplified, projected and redrawn. Checked 22 November 2026.',
      url: 'https://services-ap1.arcgis.com/P744lA0wf4LlBZ84/arcgis/rest/services/Vicmap_Admin/FeatureServer/10',
    },
    {
      id: 'abs-erp',
      label: 'Council population',
      text: 'Australian Bureau of Statistics, Regional population, Estimated Resident Population by Local Government Area (2025), as at 30 June 2025, CC BY 4.0. Used to show checked places per 10,000 residents. Checked 5 December 2026.',
      url: 'https://data.api.abs.gov.au/rest/data/ABS,ABS_ANNUAL_ERP_LGA2025,1.0.0',
    },
    {
      id: 'abs-seifa',
      label: 'Area disadvantage',
      text: 'Australian Bureau of Statistics, Socio-Economic Indexes for Areas (SEIFA) 2021, Index of Relative Socio-economic Disadvantage by Local Government Area (decile within Australia), CC BY 4.0. Used to set need beside checked places. Checked 5 December 2026.',
      url: 'https://data.api.abs.gov.au/rest/data/ABS,ABS_SEIFA2021_LGA,1.1.0',
    },
    {
      id: 'vicmap-address',
      label: 'Street list',
      text: 'Vicmap Address, State of Victoria (Department of Transport and Planning), CC BY 4.0. A sample of address points reduced to one point per street and suburb, so a typed address is matched to a street, not a house. Checked 2 December 2026.',
      url: 'https://services-ap1.arcgis.com/P744lA0wf4LlBZ84/arcgis/rest/services/Vicmap_Address/FeatureServer/0',
    },
    {
      id: 'clue-register',
      label: 'Council census 2024',
      text: 'City of Melbourne, "Cafe, restaurant, bistro seats" and "Business establishments location and industry classification" (Census of Land Use and Employment), census year 2024, licence "CC BY" with the licence link https://creativecommons.org/licenses/by/4.0/legalcode (Creative Commons Attribution 4.0 International), as shown on the City of Melbourne Open Data dataset pages. From the second we take only takeaway, supermarket and grocer, fruit and vegetable and bakery businesses not already in our lists. Trading name, address and position are the council\'s own, used with attribution. The list is a yearly census, not checked by us: a place may have closed, moved or been renamed. It has no prices or hours. Checked 8 December 2026.',
      url: 'https://data.melbourne.vic.gov.au/explore/dataset/cafes-and-restaurants-with-seating-capacity/information/',
    },
    {
      id: 'liquor-register',
      label: 'Liquor licence register',
      text: 'Liquor Control Victoria, "Victorian liquor licences by location" (DataVic), all active licences as of 30 September 2026, licence "Creative Commons Attribution 4.0 International" (https://creativecommons.org/licenses/by/4.0/), as shown on the dataset page. We changed it: only restaurant and cafe licences in Greater Melbourne, Geelong and the Mornington Peninsula; names and addresses recased and points rounded; rows with no trading name, or with a map point that does not fit the postcode, left out; places already in our other lists left out. Licensee names are not kept. A licence is not checked by us: a place may have closed or moved, and the register has no prices or opening hours we show. Checked 7 December 2026.',
      url: 'https://discover.data.vic.gov.au/dataset/victorian-liquor-licences-by-location',
    },
    {
      id: 'casey-food-relief',
      label: 'Casey food relief list',
      text: 'City of Casey, "Emergency Food Relief Groups". The Casey portal\'s own metadata gives the licence as "CC BY 3" (CC BY 3.0, https://creativecommons.org/licenses/by/3.0/); DataVic and data.gov.au label it "other-open". We used the list to find groups, read each organisation\'s own page, and took some positions and remarks from the list. Groups we could not confirm are not shown. Checked 8 December 2026.',
      url: 'https://data.casey.vic.gov.au/explore/dataset/emergency-food-relief-groups/information/',
    },
  ];
}
