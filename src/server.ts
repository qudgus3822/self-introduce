// [변경: 2026-12-04 17:13, 김병현 수정] 자기소개 게시판 HTTP 서버(Express) 최초 작성
import { readFileSync } from 'node:fs';
import path from 'node:path';
import express, { type ErrorRequestHandler } from 'express';
import { loadConfig } from './config.js';
import { IntroRepository } from './db.js';
import { verifyAdminPassword } from './password.js';
import { validateIntroInput } from './validation.js';

const config = loadConfig();
const repo = new IntroRepository(config.dbPath);
const app = express();
const publicDir = path.join(import.meta.dirname, '..', 'public');

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

// [변경: 2026-12-04 17:40, 김병현 수정] 제목·공개 주소(링크 미리보기용)를 환경변수 값으로 채운 index.html 을 한 번만 만들어 둔다
const indexHtml = readFileSync(path.join(publicDir, 'index.html'), 'utf8')
  .replaceAll('__APP_TITLE__', escapeHtml(config.appTitle))
  .replaceAll('__PUBLIC_URL__', escapeHtml(config.publicUrl));

app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

app.get(['/', '/index.html'], (_req, res) => {
  res.set('Cache-Control', 'no-cache').type('html').send(indexHtml);
});
app.use(express.static(publicDir, { index: false }));

app.get('/healthz', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/intros', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.normalize('NFC').trim().slice(0, 20) : '';
  res.json({ items: repo.list(q) });
});

app.post('/api/intros', (req, res) => {
  const result = validateIntroInput(req.body);
  if (!result.ok) {
    res.status(400).json({ errors: result.errors });
    return;
  }
  res.status(201).json({ item: repo.create(result.value) });
});

app.delete('/api/intros/:id', (req, res) => {
  if (!config.adminPasswordPrefix) {
    res.status(503).json({ error: '관리자 비밀번호가 설정되지 않아 삭제할 수 없습니다.' });
    return;
  }
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: '잘못된 요청입니다.' });
    return;
  }
  const password: unknown = req.body?.password;
  if (!verifyAdminPassword(password, config)) {
    res.status(403).json({ error: '비밀번호가 올바르지 않습니다.' });
    return;
  }
  if (!repo.delete(id)) {
    res.status(404).json({ error: '이미 삭제되었거나 없는 자기소개입니다.' });
    return;
  }
  res.status(204).end();
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: '없는 API 입니다.' });
});

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const status = typeof err?.status === 'number' && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? '서버 오류가 발생했습니다.' : '잘못된 요청입니다.' });
};
app.use(errorHandler);

const server = app.listen(config.port, () => {
  console.info(`self-introduce listening on :${config.port} (db: ${config.dbPath})`);
  if (!config.adminPasswordPrefix) {
    console.warn('ADMIN_PASSWORD_PREFIX 가 설정되지 않아 삭제 기능이 비활성화되었습니다.');
  }
});

// 컨테이너에서 PID 1 로 실행되므로 종료 신호를 직접 처리해 DB 를 안전하게 닫는다
function shutdown(signal: string): void {
  console.info(`${signal} received, shutting down`);
  server.close(() => {
    repo.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
