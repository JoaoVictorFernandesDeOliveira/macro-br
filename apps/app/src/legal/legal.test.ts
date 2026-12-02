import { CURRENT_TERMS_VERSION } from '@macro-br/contracts';
import { describe, expect, it } from 'vitest';
import { privacy } from './privacy';
import { terms } from './terms';

describe('Termos e Política', () => {
  it.each([terms, privacy])('$title está na versão atual que o cadastro aceita', (doc) => {
    expect(doc.version).toBe(CURRENT_TERMS_VERSION);
  });

  it.each([terms, privacy])('$title não tem seção vazia', (doc) => {
    for (const section of doc.sections) {
      expect(section.paragraphs.length, section.title).toBeGreaterThan(0);
    }
  });

  it('a política cita as bases legais da LGPD usadas no cadastro', () => {
    const text = JSON.stringify(privacy);
    expect(text).toContain('art. 7º, I');
    expect(text).toContain('art. 11, I');
    expect(text).toContain('art. 18');
  });

  it('os termos dizem que o app é só para maiores de 18 anos', () => {
    expect(JSON.stringify(terms)).toContain('maiores de 18 anos');
  });
});
