// [변경: 2026-12-04 17:13, 김병현 수정] 자기소개 도메인 타입 최초 작성

/** 모임 참석 가능 요일 */
export type Weekday = '월' | '화' | '수' | '목' | '금' | '토' | '일';

/** 애인 유무 */
export type RelationshipStatus = '유' | '무';

/** 검증을 통과한 자기소개 작성 값 */
export interface IntroInput {
  nickname: string;
  job: string;
  workLocation: string;
  mbti: string;
  relationship: RelationshipStatus;
  drinkSmoke: string;
  idealType: string;
  hobby: string;
  favoriteFood: string;
  dislikedFood: string;
  availableDays: Weekday[];
  message: string;
}

/** API 로 내려주는 자기소개 */
export interface Intro extends IntroInput {
  id: number;
  createdAt: string;
}

/** [변경: 2026-12-14 12:59, 김병현 수정] 작성 시각을 지정해 넣는 자기소개(이전 데이터 옮기기용) */
export interface IntroImportEntry {
  input: IntroInput;
  /** ISO 8601(UTC) */
  createdAt: string;
}

/** [변경: 2026-12-14 12:59, 김병현 수정] 옮기기 결과 */
export interface IntroImportResult {
  inserted: Intro[];
  /** 같은 닉네임·작성 시각이 이미 있어서 건너뛴 항목 */
  duplicates: IntroImportEntry[];
}

/** intros 테이블의 한 행 */
export interface IntroRow {
  id: number;
  nickname: string;
  job: string;
  work_location: string;
  mbti: string;
  relationship: RelationshipStatus;
  drink_smoke: string;
  ideal_type: string;
  hobby: string;
  favorite_food: string;
  disliked_food: string;
  available_days: string;
  message: string;
  created_at: string;
}
