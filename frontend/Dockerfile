# --------------------------------------------------------------
#  Stage 1 – build the React app
# --------------------------------------------------------------
FROM node:20-alpine AS builder

# Set working directory inside the container
WORKDIR /app

# Copy only package metadata first (caches npm install)
COPY package*.json ./
RUN npm ci                     # install exact dependencies

# Copy the rest of the source code
COPY . .

# Build the production static bundle (outputs to /app/build)
RUN npm run build

# --------------------------------------------------------------
#  Stage 2 – serve the static files with nginx
# --------------------------------------------------------------
FROM nginx:alpine

# Remove the default nginx site that contains the “backend” upstream
RUN rm /etc/nginx/conf.d/default.conf

# Copy the compiled React assets into the directory nginx serves
COPY --from=builder /app/build /usr/share/nginx/html

# (Optional) expose the HTTP port – the Deployment already expects 80
EXPOSE 80

# The default nginx entrypoint (`nginx -g 'daemon off;'`) is kept
CMD ["nginx", "-g", "daemon off;"]