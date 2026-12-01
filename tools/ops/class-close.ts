// 🏁 반 수업 끝 마무리 (📜 12/1 선생님 「기록을 마무리해 줘야 해」 · 머리 🔨) — 서버 사본(JSON) 하나로 ① 반 기록 백업 JSON ② 세특 초안 xlsx
//   사용: npx vite-node tools/ops/class-close.ts -- <사본.json> <반> <출력 폴더>
//   사본 = tools/ops/class-snap.mjs 가 운영 서버를 읽기만 해서 만든 파일 (쓰기 0) · 이름 · 기록이 든 출력은 저장소 밖(비공개 칸)에만
//   세특 = 대시보드 「📝 세특 초안」과 같은 함수(classData → memoParts) · 본문 + 더 보기
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { memoryStore } from '../../src/store/device';
import { classData, memoParts } from '../../src/school/dash';
import { makeXlsx, type Cell } from '../../src/school/xlsx';
const [src, cls, outDir] = process.argv.slice(2).filter((a) => a !== '--');
if (!src || !cls || !outDir) { console.log('사용: class-close.ts <사본.json> <반> <출력 폴더>'); process.exit(2); }
const snap = JSON.parse(readFileSync(src, 'utf8')) as Record<string, unknown>;
const S = { ...memoryStore(), kind: 'server' as const }; for (const [k, v] of Object.entries(snap)) S.set(k, v);
const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
mkdirSync(outDir, { recursive: true });
// ① 백업 = 사본 그대로 (읽은 경로 · 읽은 때 · 반)
const bk = `${outDir}/${day}_${cls}_반기록.json`;
writeFileSync(bk, JSON.stringify({ cls, at: new Date().toISOString(), note: '운영 서버 읽기 사본 · 이름 · 기록 포함 · 비공개', paths: Object.keys(snap), data: snap }));
// ② 세특 초안 = 대시보드와 같은 함수
const d = classData(S, cls);
const rows: Cell[][] = [['번호', '이름', '참여 차시', '세특 초안', '더 보기']];
for (const s of [...d.studs].sort((a, b) => a.n - b.n)) { const m = memoParts(s); rows.push([s.n, s.name, s.went, m.main, m.more.join(' ')]); }
const xs = `${outDir}/${day}_${cls}_세특초안.xlsx`;
writeFileSync(xs, makeXlsx([{ name: `${cls} 세특 초안`, rows }]));
console.log('백업', bk.split('/').pop(), '· 경로', Object.keys(snap).length, '| 세특', xs.split('/').pop(), '· 학생', rows.length - 1);
