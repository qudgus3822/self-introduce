// [변경: 2026-12-04 17:13, 김병현 수정] 공통 타입 최초 작성

/** 입력 검증 결과 */
export type ValidationResult<T> = { ok: true; value: T } | { ok: false; errors: string[] };
