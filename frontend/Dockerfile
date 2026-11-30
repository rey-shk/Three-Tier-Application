# ---------- Builder stage ----------
FROM node:20-alpine AS builder
WORKDIR /app

# Install dependencies (uses lock file for exact versions)
COPY package*.json ./
RUN npm ci

# Copy source and build the production bundle
COPY . .
RUN npm run build   # creates /app/build

# ---------- Runtime stage ----------
FROM nginx:alpine

# 1️⃣ Remove the default nginx config that references "backend"
RUN rm /etc/nginx/conf.d/default.conf

# 2️⃣ Copy the static files produced by the builder into nginx’s html dir
COPY --from=builder /app/build /usr/share/nginx/html

# Expose the port that the Deployment expects
EXPOSE 80

# 3️⃣ Use nginx's default entrypoint (keeps the container alive)
CMD ["nginx", "-g", "daemon off;"]