# 1단계: 빌드
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# VITE_* 값은 빌드 때 번들에 들어간다(비밀값 금지). 필요하면 --build-arg 로 넘긴다.
ARG VITE_API_BASE_URL=
ARG VITE_SSE_ENABLED=true
ARG VITE_CAPTCHA_PROVIDER=dev
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_SSE_ENABLED=$VITE_SSE_ENABLED \
    VITE_CAPTCHA_PROVIDER=$VITE_CAPTCHA_PROVIDER
RUN npm run build

# 2단계: nginx로 정적 파일 제공 + /api 프록시
FROM nginx:1.27-alpine
# nginx 공식 이미지는 시작할 때 /etc/nginx/templates/*.template 의 ${VAR} 를 환경변수로 바꿔 conf.d 에 둔다.
# 다른 $변수($uri 등)는 건드리지 않도록 BACKEND_URL 만 치환한다.
ENV NGINX_ENVSUBST_FILTER=BACKEND_URL \
    BACKEND_URL=http://host.docker.internal:8080
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
