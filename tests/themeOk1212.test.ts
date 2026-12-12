import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkUpload } from '../src/school/packUpload';
import { DUNGEONS, themeOk } from '../src/ui/manifest';

// 🔨 2026-12-12 팩 올리기 theme 검사 = 화면 배경 표(DUNGEONS) 그대로 · rd-d10 이 「도감에 없어요」로 막히던 것
const look = { sheet: () => true, theme: themeOk, attack: () => true, builtIn: () => false };
const pack = (theme: string) => { const d = JSON.parse(fs.readFileSync('tools/pack-upload/example-ex-11.json', 'utf8')); d.theme = theme; return checkUpload(JSON.stringify(d), look); };
const themeErr = (theme: string) => pack(theme).issues.some((x) => x.at === '배경(theme)' && x.lvl === 'err');

describe('팩 theme = 화면 배경 표', () => {
  it('화면 배경 표의 모든 id 통과 (rd-d01~12 · 옛 배경 포함)', () => {
    const ids = Object.keys(DUNGEONS);
    for (let i = 1; i <= 12; i++) expect(ids).toContain(`rd-d${String(i).padStart(2, '0')}`);
    expect(ids).toContain('11-keyvault');
    for (const id of ids) expect(themeOk(id), id).toBe(true);
  });
  it('rd-d10 · 11-keyvault 팩 = 배경 ✘ 없음 · 표에 없는 id = ✘', () => {
    expect(themeErr('rd-d10')).toBe(false);
    expect(themeErr('11-keyvault')).toBe(false);
    expect(themeErr('rd-d13')).toBe(true);
    expect(themeErr('99-moon')).toBe(true);
    expect(themeOk('toString')).toBe(false);
  });
});
