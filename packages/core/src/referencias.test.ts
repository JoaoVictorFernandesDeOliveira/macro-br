import { describe, expect, it } from 'vitest';
import { formatReference, references, type ReferenceId } from './referencias.js';

describe('referências científicas', () => {
  const ids = Object.keys(references) as ReferenceId[];

  it.each(ids)('%s tem DOI válido ou endereço oficial', (id) => {
    const ref: { doi?: string; url?: string } = references[id];
    if (ref.doi !== undefined) {
      expect(ref.doi).toMatch(/^10\.\d{4,9}\/\S+$/);
    } else {
      expect(ref.url).toMatch(/^https:\/\/\S+$/);
    }
  });

  it.each(ids)('%s explica para que é usada', (id) => {
    expect(references[id].usedFor.length).toBeGreaterThan(20);
  });

  it('formata a citação com autor, ano e DOI', () => {
    expect(formatReference('mifflin1990')).toBe(
      'Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO. ' +
        'A new predictive equation for resting energy expenditure in healthy individuals. ' +
        'The American Journal of Clinical Nutrition. 1990;51(2):241-247. doi:10.1093/ajcn/51.2.241',
    );
  });
  it('fonte sem DOI usa o endereço oficial', () => {
    expect(formatReference('faoWhoUnu2004')).toMatch(/2004;.*https:\/\/www\.fao\.org\//);
  });
});
