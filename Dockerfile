# Node 22 is the current Active LTS.
# Node 18 reached End-of-Life on 2025-04-30, and Node 20 reached EOL in April 2026,
# so neither receives security updates any more.
# If your course rubric REQUIRES node:18-alpine, change the next line to:
#   FROM node:18-alpine
FROM node:22-alpine

# Tells libraries to run in production mode (skips dev-only behaviour).
ENV NODE_ENV=production

WORKDIR /app

# Copy ONLY the manifest files first. Docker caches each layer, so as long as
# package*.json doesn't change, the slow "npm install" layer is reused even when
# you edit server.js. The --chown flag makes the files owned by the non-root user.
COPY --chown=node:node package*.json ./

# Install only production dependencies.
# --omit=dev works whether or not a package-lock.json exists.
# (npm ci is stricter/faster but REQUIRES a committed lock file.)
RUN npm install --omit=dev && npm cache clean --force

# Now copy the rest of the application source.
COPY --chown=node:node . .

# Run as the built-in unprivileged "node" user (uid 1000) that ships in the image.
# Never run app containers as root if you can avoid it.
USER node

# Document the port the app listens on. (EXPOSE is metadata; it does not publish.)
EXPOSE 3000

CMD ["node", "server.js"]
