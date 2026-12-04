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
