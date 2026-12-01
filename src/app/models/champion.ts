/**
 * Champion model mapped from the Data Dragon `champion.json` response
 */
export interface Champion {
  id: string;
  key: string;
  name: string;
  title: string;
  version: string;
  image: {
    full: string;
  };
}

/**
 * Shape of the Data Dragon `champion.json` endpoint response
 */
export interface ChampionListResponse {
  version: string;
  data: Record<string, Champion>;
}
