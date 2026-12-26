import { Category } from '../models/content';
import { createPoiIcon, escapeHtml } from './poi-icon';

describe('createPoiIcon', () => {
  const istorija: Category = {
    id: 'istorija',
    name: { sr: 'Istorija', en: 'History' },
    icon: 'columns',
    color: '#a4472a',
  };
  const options = { label: 'Carska palata', index: 0 };

  const htmlOf = (category: Category | undefined, label = options.label) =>
    createPoiIcon(category, { ...options, label }).options.html as string;

  it('boji teseru bojom kategorije', () => {
    expect(htmlOf(istorija)).toContain('fill="#a4472a"');
  });

  it('koristi boju kamena kada kategorija ne postoji', () => {
    expect(htmlOf(undefined)).toContain('fill="#6f675b"');
  });

  it('koristi ikonu „info” kada ikona kategorije nije poznata', () => {
    const nepoznata = htmlOf({ ...istorija, icon: 'nepostojeca' });
    expect(nepoznata.replace('#a4472a', '#6f675b')).toBe(htmlOf(undefined));
  });

  it('prikazuje naziv mesta kao natpis', () => {
    expect(htmlOf(istorija)).toContain('<span class="poi-label">Carska palata</span>');
  });

  it('ne dozvoljava HTML u nazivu mesta', () => {
    expect(htmlOf(istorija, '<b>x</b>')).toContain('&lt;b&gt;x&lt;/b&gt;');
  });

  it('postavlja središte tesere na tačku na mapi', () => {
    expect(createPoiIcon(istorija, options).options.iconAnchor).toEqual([17, 17]);
  });
});

describe('escapeHtml', () => {
  it('menja posebne HTML znakove', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });
});
