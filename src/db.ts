// [변경: 2026-12-04 17:13, 김병현 수정] SQLite(node:sqlite) 기반 자기소개 저장소 최초 작성
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Intro, IntroInput, IntroRow, Weekday } from './types/intro.js';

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

  /** 최신순 목록. query 가 있으면 닉네임 부분 일치 검색 */
  list(query = ''): Intro[] {
    const rows = query
      ? this.db
          .prepare(`SELECT * FROM intros WHERE nickname LIKE ? ESCAPE '\\' ORDER BY id DESC`)
          .all(`%${escapeLike(query)}%`)
      : this.db.prepare('SELECT * FROM intros ORDER BY id DESC').all();
    return (rows as unknown as IntroRow[]).map(toIntro);
  }

  create(input: IntroInput): Intro {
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
        new Date().toISOString(),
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
