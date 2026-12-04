// [변경: 2026-12-04 17:13, 김병현 수정] 앱 설정 타입 최초 작성

/** 환경변수로부터 읽어 들인 앱 설정 */
export interface AppConfig {
  port: number;
  /** SQLite 파일 경로 */
  dbPath: string;
  /** 관리자 비밀번호 접두어. 미설정이면 삭제 기능이 꺼진다 */
  adminPasswordPrefix: string | null;
  /** 관리자 비밀번호 날짜 형식 (YYYY, YY, MM, DD 토큰) */
  adminPasswordDateFormat: string;
  /** 비밀번호 날짜를 계산할 시간대 */
  timeZone: string;
  /** [변경: 2026-12-04 17:40, 김병현 수정] 화면·링크 미리보기 제목 */
  appTitle: string;
  /** [변경: 2026-12-04 17:40, 김병현 수정] 링크 미리보기(og:image)에 쓰는 공개 주소. 끝에 / 없이 */
  publicUrl: string;
}
