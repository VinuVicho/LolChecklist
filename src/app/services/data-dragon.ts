import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, switchMap } from 'rxjs';
import { Champion, ChampionListResponse } from '../models/champion';

const DDRAGON_BASE_URL = 'https://ddragon.leagueoflegends.com';

/**
 * Fetches game version and champion data from Riot's Data Dragon static API
 */
@Injectable({
  providedIn: 'root'
})
export class DataDragon {
  private readonly http = inject(HttpClient);

  /**
   * Fetches the list of available game versions and returns the latest one
   */
  getLatestVersion(): Observable<string> {
    return this.http
      .get<string[]>(`${DDRAGON_BASE_URL}/api/versions.json`)
      .pipe(map(versions => versions[0]));
  }

  /**
   * Fetches the champion list for a given game version
   */
  getChampions(version: string): Observable<Champion[]> {
    return this.http
      .get<ChampionListResponse>(`${DDRAGON_BASE_URL}/cdn/${version}/data/en_US/champion.json`)
      .pipe(map(response => Object.values(response.data)));
  }

  /**
   * Fetches the champion list for the latest game version
   */
  getLatestChampions(): Observable<Champion[]> {
    return this.getLatestVersion().pipe(
      switchMap(version => this.getChampions(version))
    );
  }
}
