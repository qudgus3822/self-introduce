# [변경: 2026-12-04 17:13, 김병현 수정] 자기소개 게시판 이미지(빌드 단계 + 실행 단계) 최초 작성

# ---------- 빌드: TypeScript 컴파일 후 운영 의존성만 남김 ----------
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

# ---------- 실행 ----------
FROM node:24-alpine
ENV NODE_ENV=production \
    PORT=8080 \
    DB_PATH=/data/intros.db
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
COPY public ./public
# SQLite 파일이 쌓이는 곳. 컨테이너를 지워도 남도록 볼륨(쿠버네티스는 PVC)을 붙인다
RUN mkdir -p /data && chown node:node /data
VOLUME ["/data"]
# node 이미지의 기본 일반 사용자(uid 1000)
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- "http://127.0.0.1:${PORT}/healthz" >/dev/null || exit 1
CMD ["node", "dist/server.js"]
