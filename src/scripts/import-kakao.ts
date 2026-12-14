// [변경: 2026-12-14 12:59, 김병현 수정] 카카오톡 게시판의 자기소개 댓글을 이 게시판 DB 로 옮기는 명령 최초 작성
//
// 사용법 (먼저 npm run build)
//   node dist/scripts/import-kakao.js data/kakao.txt            미리보기만(DB 를 건드리지 않음)
//   node dist/scripts/import-kakao.js data/kakao.txt --apply    DB_PATH 의 DB 에 저장
//   node dist/scripts/import-kakao.js --apply < data/kakao.txt  파일 대신 표준입력으로
//
// 같은 닉네임·작성 시각이 이미 있으면 건너뛰므로, 댓글이 늘어난 뒤 전체를 다시 붙여 넣어 돌려도 새 댓글만 들어간다.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { loadConfig } from '../config.js';
import { IntroRepository } from '../db.js';
import { parseKakaoBoard } from '../kakao.js';

const USAGE = `사용법: node dist/scripts/import-kakao.js [파일] [--apply] [--db <경로>]

  파일        카카오톡 게시판에서 복사한 텍스트 파일. 없으면 표준입력에서 읽음
  --apply     DB 에 저장. 없으면 미리보기만
  --db        저장할 SQLite 파일(기본: 환경변수 DB_PATH, 없으면 ./data/intros.db)`;

function readInput(file: string | undefined): string {
  if (file && file !== '-') return readFileSync(file, 'utf8');
  if (process.stdin.isTTY) {
    console.error(USAGE);
    process.exit(2);
  }
  return readFileSync(0, 'utf8');
}

function main(): void {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      apply: { type: 'boolean', default: false },
      db: { type: 'string' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  if (values.help) {
    console.info(USAGE);
    return;
  }

  const { intros, skipped } = parseKakaoBoard(readInput(positionals[0]));
  const ready = intros.filter((r) => r.entry);
  const failed = intros.filter((r) => !r.entry);

  for (const { comment, entry, notes, errors } of intros) {
    const head = `${entry ? '✅' : '❌'} ${comment.author} · ${comment.dateText}`;
    console.info(head);
    if (entry) {
      const { mbti, relationship, availableDays } = entry.input;
      console.info(`   ${mbti} · 애인 ${relationship} · ${availableDays.join('')}`);
    }
    for (const note of notes) console.info(`   ↳ ${note}`);
    for (const error of errors) console.info(`   ✗ ${error}`);
  }
  if (skipped.length > 0) {
    console.info('');
    for (const { comment, reason } of skipped) {
      console.info(`⏭  ${comment.author} · ${comment.dateText} — ${reason}`);
    }
  }

  console.info('');
  console.info(`옮길 수 있음 ${ready.length}개 · 오류 ${failed.length}개 · 건너뜀 ${skipped.length}개`);
  if (intros.length === 0 && skipped.length === 0) {
    console.info("댓글을 하나도 찾지 못했습니다. '작성자 줄 → 날짜 줄(예: 12월 1일 오후 3:49) → 본문' 형태인지 확인해 주세요.");
  }

  if (!values.apply) {
    console.info('미리보기입니다. 저장하려면 --apply 를 붙여 다시 실행하세요.');
  } else if (ready.length > 0) {
    const dbPath = values.db ?? loadConfig().dbPath;
    const repo = new IntroRepository(dbPath);
    try {
      // 예전 글부터 넣어 id 도 작성 순서를 따르게 한다
      const entries = ready
        .flatMap((r) => (r.entry ? [r.entry] : []))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const { inserted, duplicates } = repo.importMany(entries);
      console.info(`저장 완료(${dbPath}): 새로 ${inserted.length}개, 이미 있어서 건너뜀 ${duplicates.length}개`);
    } finally {
      repo.close();
    }
  }

  // 오류가 있으면 원문을 고쳐 다시 돌리도록 실패 코드로 끝낸다
  if (failed.length > 0) process.exitCode = 1;
}

main();
