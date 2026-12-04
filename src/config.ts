// [변경: 2026-12-04 17:13, 김병현 수정] 환경변수 기반 설정 로더 최초 작성
import type { AppConfig } from './types/config.js';

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const port = Number(env.PORT ?? 3000);
  // 공개 저장소에 비밀번호 규칙이 노출되지 않도록 접두어는 코드에 기본값을 두지 않는다
  const prefix = env.ADMIN_PASSWORD_PREFIX?.normalize('NFC').trim();

  return {
    port: Number.isInteger(port) && port > 0 ? port : 3000,
    dbPath: env.DB_PATH ?? './data/intros.db',
    adminPasswordPrefix: prefix ? prefix : null,
    adminPasswordDateFormat: env.ADMIN_PASSWORD_DATE_FORMAT ?? 'YYYYMMDD',
    timeZone: env.ADMIN_PASSWORD_TIMEZONE ?? 'Asia/Seoul',
    // [변경: 2026-12-04 17:40, 김병현 수정] 제목·공개 주소 설정 추가
    appTitle: env.APP_TITLE?.trim() || '우리 모임 자기소개',
    publicUrl: (env.PUBLIC_URL ?? '').trim().replace(/\/+$/, ''),
  };
}
