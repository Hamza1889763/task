# ---------- TaskBoard Frontend (multi-stage) ----------
# Stage 1: build/validate the static assets with Node
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json build.js ./
COPY src ./src
RUN npm run build

# Stage 2: serve with Nginx (small final image)
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=3s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
CMD ["nginx", "-g", "daemon off;"]
