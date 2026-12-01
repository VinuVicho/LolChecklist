import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ChampionChecklist } from './components/champion-checklist/champion-checklist';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ChampionChecklist],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('lol-checklist');
}
