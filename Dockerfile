FROM node:22-alpine

WORKDIR /app

# Copy schema SQL agar bootstrapCloudDb dapat menginisialisasi database kosong
COPY database/schema.sql ./database/schema.sql

# Install dependency produksi backend
COPY backend/package*.json ./backend/
WORKDIR /app/backend
RUN npm ci --omit=dev

# Copy seluruh source code backend
COPY backend/ ./

# Pastikan folder unggahan privat tersedia (dapat di-mount ke Persistent Volume di cloud)
RUN mkdir -p /app/backend/private-verifications /app/backend/private-portfolios

ENV NODE_ENV=production
ENV PORT=5000
ENV TRUST_PROXY=1

EXPOSE 5000

CMD ["npm", "run", "start:cloud"]
