import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Poi } from '../models/content';
import { ContentService } from './content.service';

describe('ContentService', () => {
  let service: ContentService;
  let httpTesting: HttpTestingController;

  const poi: Poi = {
    id: 'test-mesto',
    name: { sr: 'Test mesto', en: 'Test place' },
    categoryId: 'istorija',
    lat: 44.97,
    lng: 19.61,
    shortDescription: { sr: 'Opis', en: 'Description' },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ContentService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('učitava mesta iz data/pois.json', () => {
    let result: Poi[] | undefined;
    service.getPois().subscribe((pois) => (result = pois));

    httpTesting.expectOne('data/pois.json').flush([poi]);

    expect(result).toEqual([poi]);
  });

  it('preuzima datoteku samo jednom i kad se pozove više puta', () => {
    service.getPois().subscribe();
    service.getPois().subscribe();

    httpTesting.expectOne('data/pois.json').flush([poi]);
  });

  it('učitava kategorije i ture iz svojih datoteka', () => {
    service.getCategories().subscribe();
    service.getTours().subscribe();

    httpTesting.expectOne('data/categories.json').flush([]);
    httpTesting.expectOne('data/tours.json').flush([]);
  });
});
