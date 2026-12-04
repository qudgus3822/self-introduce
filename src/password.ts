// [변경: 2026-12-04 17:13, 김병현 수정] '접두어+오늘날짜' 관리자 비밀번호 검증 최초 작성
import { timingSafeEqual } from 'node:crypto';
import { toDubeolsikKeys } from './keyboard.js';
import type { AppConfig } from './types/config.js';

/** 지정한 시간대 기준 날짜를 YYYY/YY/MM/DD 토큰 형식으로 만든다 */
export function formatDate(date: Date, format: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '';
  const year = pick('year');
  const tokens: Record<string, string> = {
    YYYY: year,
    YY: year.slice(-2),
    MM: pick('month'),
    DD: pick('day'),
  };
  return format.replace(/YYYY|YY|MM|DD/g, (token) => tokens[token] ?? token);
}

/**
 * 오늘 받아 주는 관리자 비밀번호 목록. 접두어가 없으면 빈 배열
 * [변경: 2026-12-04 17:13, 김병현 수정] 한/영 전환 없이 친 입력('관악' → 'rhksdkr')도 받도록 두벌식 변환값을 함께 허용
 */
export function acceptedAdminPasswords(config: AppConfig, now: Date = new Date()): string[] {
  if (!config.adminPasswordPrefix) return [];
  const date = formatDate(now, config.adminPasswordDateFormat, config.timeZone);
  const prefixes = new Set([config.adminPasswordPrefix, toDubeolsikKeys(config.adminPasswordPrefix)]);
  return [...prefixes].map((prefix) => prefix + date);
}

function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  return aBuf.length === bBuf.length && timingSafeEqual(aBuf, bBuf);
}

export function verifyAdminPassword(input: unknown, config: AppConfig, now: Date = new Date()): boolean {
  if (typeof input !== 'string') return false;
  // 맥/아이폰 입력기의 한글 자모 분리(NFD)와 앞뒤 공백을 흡수한다
  const actual = input.normalize('NFC').trim();
  return acceptedAdminPasswords(config, now).some((expected) => safeEqual(actual, expected));
}
