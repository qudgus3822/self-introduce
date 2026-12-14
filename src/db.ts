// [변경: 2026-12-04 17:13, 김병현 수정] SQLite(node:sqlite) 기반 자기소개 저장소 최초 작성
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Intro, IntroImportEntry, IntroImportResult, IntroInput, IntroRow, Weekday } from './types/intro.js';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS intros (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    nickname       TEXT NOT NULL,
    job            TEXT NOT NULL,
    work_location  TEXT NOT NULL,
    mbti           TEXT NOT NULL,
    relationship   TEXT NOT NULL,
    drink_smoke    TEXT NOT NULL,
    ideal_type     TEXT NOT NULL,
    hobby          TEXT NOT NULL,
    favorite_food  TEXT NOT NULL,
    disliked_food  TEXT NOT NULL,
    available_days TEXT NOT NULL,
    message        TEXT NOT NULL,
    created_at     TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_intros_nickname ON intros (nickname);
`;

function toIntro(row: IntroRow): Intro {
  return {
    id: row.id,
    nickname: row.nickname,
    job: row.job,
    workLocation: row.work_location,
    mbti: row.mbti,
    relationship: row.relationship,
    drinkSmoke: row.drink_smoke,
    idealType: row.ideal_type,
    hobby: row.hobby,
    favoriteFood: row.favorite_food,
    dislikedFood: row.disliked_food,
    // '월화수' 처럼 저장된 문자열을 요일 배열로 되돌린다
    availableDays: [...row.available_days] as Weekday[],
    message: row.message,
    createdAt: row.created_at,
  };
}

/** LIKE 검색어의 와일드카드 문자를 이스케이프한다 */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export class IntroRepository {
  private readonly db: DatabaseSync;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') mkdirSync(path.dirname(dbPath), { recursive: true });
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000;');
    this.db.exec(SCHEMA);
  }

  /**
   * 최신순 목록. query 가 있으면 닉네임 부분 일치 검색
   * [변경: 2026-12-14 12:59, 김병현 수정] 옮겨 온 예전 자기소개가 날짜 순서대로 섞이도록 id 대신 작성 시각 기준으로 정렬
   */
  list(query = ''): Intro[] {
    const rows = query
      ? this.db
          .prepare(`SELECT * FROM intros WHERE nickname LIKE ? ESCAPE '\\' ORDER BY created_at DESC, id DESC`)
          .all(`%${escapeLike(query)}%`)
      : this.db.prepare('SELECT * FROM intros ORDER BY created_at DESC, id DESC').all();
    return (rows as unknown as IntroRow[]).map(toIntro);
  }

  create(input: IntroInput): Intro {
    return this.insert(input, new Date().toISOString());
  }

  /**
   * [변경: 2026-12-14 12:59, 김병현 수정] 작성 시각을 지정해 한 트랜잭션으로 넣는다(이전 데이터 옮기기용).
   * 같은 닉네임·작성 시각이 이미 있으면 건너뛰므로 같은 원본으로 여러 번 돌려도 중복되지 않는다
   */
  importMany(entries: readonly IntroImportEntry[]): IntroImportResult {
    const exists = this.db.prepare('SELECT 1 FROM intros WHERE nickname = ? AND created_at = ? LIMIT 1');
    const result: IntroImportResult = { inserted: [], duplicates: [] };
    this.db.exec('BEGIN IMMEDIATE');
    try {
      for (const entry of entries) {
        if (exists.get(entry.input.nickname, entry.createdAt)) {
          result.duplicates.push(entry);
          continue;
        }
        result.inserted.push(this.insert(entry.input, entry.createdAt));
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
    return result;
  }

  /** [변경: 2026-12-14 12:59, 김병현 수정] create 의 INSERT 를 작성 시각을 받도록 분리 */
  private insert(input: IntroInput, createdAt: string): Intro {
    const row = this.db
      .prepare(
        `INSERT INTO intros (
           nickname, job, work_location, mbti, relationship, drink_smoke, ideal_type,
           hobby, favorite_food, disliked_food, available_days, message, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING *`,
      )
      .get(
        input.nickname,
        input.job,
        input.workLocation,
        input.mbti,
        input.relationship,
        input.drinkSmoke,
        input.idealType,
        input.hobby,
        input.favoriteFood,
        input.dislikedFood,
        input.availableDays.join(''),
        input.message,
        createdAt,
      );
    return toIntro(row as unknown as IntroRow);
  }

  /** 삭제되면 true, 대상이 없으면 false */
  delete(id: number): boolean {
    const result = this.db.prepare('DELETE FROM intros WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }

  close(): void {
    this.db.close();
  }
}
