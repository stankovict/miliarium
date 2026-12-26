import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MapView } from './map-view/map-view';
import { UpdateNotice } from './update-notice/update-notice';

@Component({
  imports: [RouterOutlet, MapView, UpdateNotice],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('probus');
}
