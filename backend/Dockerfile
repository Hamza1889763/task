# ---------- TaskBoard Backend (Node.js + Express) ----------
FROM node:20-alpine
WORKDIR /app

# Install only production dependencies (layer cached until package.json changes)
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY src ./src

ENV NODE_ENV=production \
    PORT=5000
EXPOSE 5000

# Run as the non-root "node" user
USER node

HEALTHCHECK --interval=15s --timeout=3s --retries=5 \
  CMD wget -qO- http://127.0.0.1:5000/api/health || exit 1

CMD ["node", "src/server.js"]
