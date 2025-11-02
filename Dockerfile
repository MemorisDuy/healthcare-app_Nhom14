# Dockerfile cho Healthcare App
FROM node:18-alpine

# Thiết lập thư mục làm việc
WORKDIR /app

# Copy package files
COPY package*.json ./

# Cài đặt dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Tạo thư mục logs
RUN mkdir -p logs

# Tạo user non-root
RUN addgroup -g 1001 -S nodejs
RUN adduser -S healthcare -u 1001

# Chuyển quyền sở hữu
RUN chown -R healthcare:nodejs /app
USER healthcare

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# Start application
CMD ["npm", "start"]





