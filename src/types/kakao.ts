// [변경: 2026-12-14 12:59, 김병현 수정] 카카오톡 게시판 댓글 옮기기 타입 최초 작성
import type { IntroImportEntry } from './intro.js';

/** 붙여 넣은 게시판 텍스트에서 잘라 낸 댓글 하나 */
export interface KakaoComment {
  /** 작성자 줄(카카오톡 닉네임). 예: '히웅 98 구로 남' */
  author: string;
  /** 날짜 줄 원문. 예: '12월 1일 오후 3:49' */
  dateText: string;
  /** 작성 시각 ISO 8601(UTC) */
  createdAt: string;
  /** 본문 줄(앞뒤 빈 줄 제외) */
  body: string[];
}

/** 자기소개 양식으로 읽은 댓글 */
export interface KakaoIntroResult {
  comment: KakaoComment;
  /** 옮길 수 있으면 넣을 값, 아니면 null */
  entry: IntroImportEntry | null;
  /** 원문을 바꿔 넣은 내역(확인용) */
  notes: string[];
  /** 옮길 수 없는 이유 */
  errors: string[];
}

/** 자기소개가 아니어서 건너뛴 댓글 */
export interface KakaoSkippedComment {
  comment: KakaoComment;
  reason: string;
}

export interface KakaoParseResult {
  intros: KakaoIntroResult[];
  skipped: KakaoSkippedComment[];
}
