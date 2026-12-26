import { placeUrl, poiIdFromPath } from './share-link';

describe('share-link', () => {
  it('pravi adresu mesta na istom sajtu', () => {
    expect(placeUrl('https://probusirmium.netlify.app', 'carska-palata')).toBe(
      'https://probusirmium.netlify.app/mesto/carska-palata',
    );
  });

  it('čita oznaku mesta iz putanje', () => {
    expect(poiIdFromPath('/mesto/carska-palata')).toBe('carska-palata');
    expect(poiIdFromPath('/mesto/muzej-srema?x=1')).toBe('muzej-srema');
  });

  it('za ostale putanje ne vraća ništa', () => {
    expect(poiIdFromPath('/')).toBeUndefined();
    expect(poiIdFromPath('/ture')).toBeUndefined();
  });
});
