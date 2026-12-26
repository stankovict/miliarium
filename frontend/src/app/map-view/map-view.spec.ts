import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Category, Poi } from '../models/content';
import { ContentService } from '../services/content.service';
import { MapView } from './map-view';

describe('MapView', () => {
  let component: MapView;
  let fixture: ComponentFixture<MapView>;

  const categories: Category[] = [
    { id: 'istorija', name: { sr: 'Istorija', en: 'History' }, icon: 'columns', color: '#8b5a2b' },
  ];

  const pois: Poi[] = [
    {
      id: 'prvo',
      name: { sr: 'Prvo mesto', en: 'First place' },
      categoryId: 'istorija',
      lat: 44.97,
      lng: 19.61,
      shortDescription: { sr: 'Opis', en: 'Description' },
    },
    {
      id: 'drugo',
      name: { sr: 'Drugo mesto', en: 'Second place' },
      categoryId: 'nepostojeca',
      lat: 44.96,
      lng: 19.62,
      shortDescription: { sr: 'Opis', en: 'Description' },
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MapView],
      providers: [
        {
          provide: ContentService,
          useValue: { getCategories: () => of(categories), getPois: () => of(pois) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MapView);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('prikazuje po jedan marker za svako mesto', () => {
    const markers = fixture.nativeElement.querySelectorAll('.poi-marker');
    expect(markers.length).toBe(2);
  });

  it('daje markeru naziv mesta kao opis', () => {
    const marker = fixture.nativeElement.querySelector('.poi-marker') as HTMLElement;
    expect(marker.getAttribute('title')).toBe('Prvo mesto');
  });
});
