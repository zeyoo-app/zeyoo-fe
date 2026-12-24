import { tr } from '@/shared/i18n/translate';

/**
 * Google Places Autocomplete (Places API, New) for brand addresses only. The script is
 * loaded on first use with the key the page passes in (GOOGLE_PLACES_API_KEY); without
 * a key the "Where" step is hidden.
 */
export interface PlaceSuggestion {
  placeId: string;
  primary: string;
  secondary: string;
  /** Resolves the suggestion's coordinates and formatted address. */
  resolve: () => Promise<{ address: string; lat: number; lng: number; name: string }>;
}

// Only the parts of the Maps JS API used here.
interface PlacePrediction {
  placeId: string;
  mainText: { text: string } | null;
  secondaryText: { text: string } | null;
  toPlace(): {
    fetchFields(request: { fields: string[] }): Promise<unknown>;
    formattedAddress?: string | null;
    displayName?: string | null;
    location?: { lat(): number; lng(): number } | null;
  };
}
interface PlacesLibrary {
  AutocompleteSessionToken: new () => object;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions(request: {
      input: string;
      sessionToken: object;
      language?: string;
    }): Promise<{ suggestions: { placePrediction: PlacePrediction | null }[] }>;
  };
}
interface GoogleMapsGlobal {
  maps: { importLibrary(name: 'places'): Promise<PlacesLibrary> };
}

let loading: Promise<PlacesLibrary> | null = null;

function loadPlaces(apiKey: string, language: string): Promise<PlacesLibrary> {
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const existing = (window as unknown as { google?: GoogleMapsGlobal }).google;
    if (existing?.maps?.importLibrary) {
      resolve();
      return;
    }
    const callback = '__zeyooPlacesReady';
    (window as unknown as Record<string, () => void>)[callback] = () => resolve();
    const params = new URLSearchParams({
      key: apiKey,
      v: 'weekly',
      loading: 'async',
      language,
      callback,
    });
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    script.async = true;
    script.onerror = () => {
      loading = null;
      reject(new Error(tr("Could not load Google Maps.")));
    };
    document.head.appendChild(script);
  }).then(() =>
    (window as unknown as { google: GoogleMapsGlobal }).google.maps.importLibrary('places'),
  );
  return loading;
}

/** A search session: one token per address picked, as Google bills by session. */
export function createPlacesSearch(apiKey: string, language: string) {
  let token: object | null = null;
  return {
    async suggest(input: string): Promise<PlaceSuggestion[]> {
      const places = await loadPlaces(apiKey, language);
      token ??= new places.AutocompleteSessionToken();
      const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input,
        sessionToken: token,
        language,
      });
      return suggestions.flatMap(({ placePrediction }) => {
        if (!placePrediction) return [];
        return [
          {
            placeId: placePrediction.placeId,
            primary: placePrediction.mainText?.text ?? '',
            secondary: placePrediction.secondaryText?.text ?? '',
            resolve: async () => {
              const place = placePrediction.toPlace();
              await place.fetchFields({ fields: ['formattedAddress', 'location', 'displayName'] });
              token = null;
              if (!place.location) throw new Error(tr("This place has no location."));
              return {
                address: place.formattedAddress ?? placePrediction.mainText?.text ?? '',
                name: place.displayName ?? placePrediction.mainText?.text ?? '',
                lat: place.location.lat(),
                lng: place.location.lng(),
              };
            },
          },
        ];
      });
    },
  };
}
