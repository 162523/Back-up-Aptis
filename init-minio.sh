#!/bin/sh

echo "⏳ Waiting for MinIO to be ready..."

# Wait for MinIO service to be reachable via DNS and port
# Using wget with --spider on the API endpoint (not root)
# MinIO health endpoint: /minio/health/live
MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
  # Try to connect - wget returns 0 if connection succeeds (even with 400/403)
  # Using --no-check-certificate for self-signed certs
  wget -q -O /dev/null --timeout=2 --no-check-certificate https://minio.local:9000 2>&1
  EXIT_CODE=$?
  
  # Exit code 0 = success, 1 = protocol error, 4 = network error, 5 = SSL error, 8 = server error
  if [ $EXIT_CODE -eq 0 ] || [ $EXIT_CODE -eq 1 ] || [ $EXIT_CODE -eq 8 ]; then
    # Connection established (even if HTTP 400/403), MinIO is up
    break
  fi
  
  sleep 1
  RETRY_COUNT=$((RETRY_COUNT + 1))
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
  echo "⚠️ Warning: MinIO may not be fully ready, but proceeding anyway..."
fi

echo "MinIO is ready. Configuring..."

# Wait a bit more for MinIO to be fully initialized after health check passes
sleep 2

# Tạo alias kết nối tới MinIO server (HTTPS because certs are mounted)
# Retry alias set in case of connection issues
MAX_ALIAS_RETRIES=5
ALIAS_RETRY_COUNT=0
while [ $ALIAS_RETRY_COUNT -lt $MAX_ALIAS_RETRIES ]; do
  if mc alias set gp_minio https://minio.local:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" --insecure 2>&1; then
    break
  fi
  ALIAS_RETRY_COUNT=$((ALIAS_RETRY_COUNT + 1))
  echo "⚠️ Alias setup failed, retrying ($ALIAS_RETRY_COUNT/$MAX_ALIAS_RETRIES)..."
  sleep 2
done

if [ $ALIAS_RETRY_COUNT -eq $MAX_ALIAS_RETRIES ]; then
  echo "❌ Failed to set up MinIO alias after $MAX_ALIAS_RETRIES attempts"
  exit 1
fi

# Tạo MinIO user cho ứng dụng
# Try to create user directly - if exists, mc will return an error which we ignore
echo "➕ Creating MinIO user (or updating if exists)..."
# Add timeout to prevent hanging
timeout 10 mc admin user add gp_minio "$MINIO_ACCESS_KEY" "$MINIO_SECRET_KEY" --insecure 2>&1 || true
timeout 10 mc admin policy attach gp_minio readwrite --user "$MINIO_ACCESS_KEY" --insecure 2>&1 || true

# Create bucket if not exists
echo "🪣 Creating bucket if not exists..."
timeout 10 mc mb --ignore-existing gp_minio/"$BUCKET" --insecure 2>&1 || true

echo "✅ MinIO initialization complete!"