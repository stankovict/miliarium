import { Category } from '../models/content';
import { DRAWINGS, FALLBACK_COLOR, createPoiIcon, escapeHtml, shade } from './poi-icon';

describe('createPoiIcon', () => {
  const istorija: Category = {
    id: 'istorija',
    name: { sr: 'Istorija', en: 'History' },
    icon: 'columns',
    color: '#b4492b',
  };
  const options = { label: 'Carska palata', index: 0 };

  const htmlOf = (category: Category | undefined, label = options.label, index = 0) =>
    createPoiIcon(category, { label, index }).options.html as string;

  it('boji novčić bojom kategorije', () => {
    expect(htmlOf(istorija)).toContain('stop-color="#b4492b"');
  });

  it('utiskuje crtež kategorije', () => {
    expect(htmlOf(istorija)).toContain(`d="${DRAWINGS['columns']}"`);
  });

  it('koristi boju kamena i slovo „i” kada kategorija ne postoji', () => {
    expect(htmlOf(undefined)).toContain(`stop-color="${FALLBACK_COLOR}"`);
    expect(htmlOf(undefined)).toContain(`d="${DRAWINGS['info']}"`);
  });

  it('koristi boju kamena kada boja kategorije nije ispravna', () => {
    expect(htmlOf({ ...istorija, color: 'red" onload="x' })).toContain(
      `stop-color="${FALLBACK_COLOR}"`,
    );
  });

  it('svaki novčić ima svoj prelaz boje', () => {
    expect(htmlOf(istorija, 'a', 3)).toContain('id="coin-3"');
    expect(htmlOf(istorija, 'a', 3)).toContain('url(#coin-3)');
  });

  it('prikazuje naziv mesta kao natpis', () => {
    expect(htmlOf(istorija)).toContain('<span class="poi-label">Carska palata</span>');
  });

  it('ne dozvoljava HTML u nazivu mesta', () => {
    expect(htmlOf(istorija, '<b>x</b>')).toContain('&lt;b&gt;x&lt;/b&gt;');
  });

  it('postavlja središte novčića na tačku na mapi', () => {
    expect(createPoiIcon(istorija, options).options.iconAnchor).toEqual([16, 16]);
  });
});

describe('shade', () => {
  it('posvetljava i potamnjuje boju', () => {
    expect(shade('#808080', 0.5)).toBe('#c0c0c0');
    expect(shade('#808080', -0.5)).toBe('#404040');
  });
});

describe('escapeHtml', () => {
  it('menja posebne HTML znakove', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });
});
