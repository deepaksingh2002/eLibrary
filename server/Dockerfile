FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr-eng ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund
COPY tsconfig.json ./
COPY src ./src
RUN npm run build
RUN mkdir -p .cache/tessdata && cp /usr/share/tesseract-ocr/*/tessdata/eng.traineddata .cache/tessdata/ && chown -R node:node .cache
USER node
EXPOSE 5000
CMD ["node", "dist/server.js"]
