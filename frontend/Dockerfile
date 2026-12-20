FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ARG VITE_API_BASE_URL
RUN if [ -z "$VITE_API_BASE_URL" ]; then \
      echo "VITE_API_BASE_URL must be set to the backend public origin" >&2; \
      exit 1; \
    fi && VITE_API_BASE_URL="$VITE_API_BASE_URL" npm run build

FROM nginx:stable-alpine
ENV PORT=8080
ENV NGINX_ENVSUBST_FILTER="^PORT$"
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
