FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api
RUN npm ci --workspace=@beira/api --workspace=@beira/shared --include-workspace-root
RUN npm run build -w @beira/api
ENV PORT=4000
EXPOSE 4000
CMD ["node", "apps/api/dist/index.js"]
