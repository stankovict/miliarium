import { Category } from '../models/content';
import { createPoiIcon } from './poi-icon';

describe('createPoiIcon', () => {
  const istorija: Category = {
    id: 'istorija',
    name: { sr: 'Istorija', en: 'History' },
    icon: 'columns',
    color: '#8b5a2b',
  };

  it('boji marker bojom kategorije', () => {
    const html = createPoiIcon(istorija).options.html as string;
    expect(html).toContain('fill="#8b5a2b"');
  });

  it('koristi sivu boju kada kategorija ne postoji', () => {
    const html = createPoiIcon(undefined).options.html as string;
    expect(html).toContain('fill="#546e7a"');
  });

  it('koristi ikonu „info” kada ikona kategorije nije poznata', () => {
    const nepoznata = createPoiIcon({ ...istorija, icon: 'nepostojeca' }).options.html as string;
    const info = createPoiIcon(undefined).options.html as string;
    expect(nepoznata.replace('#8b5a2b', '#546e7a')).toBe(info);
  });
});
