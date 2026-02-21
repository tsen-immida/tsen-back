#!/bin/bash

# 보안 키 생성 스크립트
# 프로덕션 환경에서 사용할 안전한 비밀번호와 키를 생성합니다

set -euo pipefail

echo "Generating secure keys for production..."
echo ""

# JWT Secret 생성 (32바이트)
JWT_SECRET=$(openssl rand -base64 32 | tr -d '\n')
echo "JWT_SECRET=$JWT_SECRET"

# Session Secret 생성 (32바이트)
SESSION_SECRET=$(openssl rand -base64 32 | tr -d '\n')
echo "SESSION_SECRET=$SESSION_SECRET"

# 데이터베이스 패스워드 생성 (16자리, 영문+숫자+특수문자)
DB_PASSWORD=$(openssl rand -base64 24 | tr -d '+/=' | head -c 16)
echo "DB_PASSWORD=$DB_PASSWORD"

# 데이터베이스 사용자 이름 생성 (보안상 기본값 사용 안함)
DB_USER="tsen_$(openssl rand -hex 4)"
echo "DB_USER=$DB_USER"

echo ""
echo "Generated secure credentials:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "JWT_SECRET=$JWT_SECRET"
echo "SESSION_SECRET=$SESSION_SECRET"
echo "DB_USER=$DB_USER"
echo "DB_PASSWORD=$DB_PASSWORD"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "IMPORTANT SECURITY NOTICE:"
echo "1. 이 키들을 안전한 곳에 저장하세요"
echo "2. .env.production 파일에 복사한 후 이 출력을 삭제하세요"
echo "3. 절대 Git에 커밋하거나 공유하지 마세요"
echo "4. 정기적으로 키를 변경하는 것을 권장합니다"
echo ""

# .env.production 파일이 이미 존재하는지 확인
if [[ -f .env.production ]]; then
    echo "Warning: .env.production file already exists"
    read -p "Do you want to overwrite it? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Cancelled. Please manually update your .env.production file."
        exit 0
    fi
fi

# .env.production 파일 생성
cat > .env.production << EOF
# Production Environment - Generated on $(date)
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# Database
DATABASE_URL="mysql://${DB_USER}:${DB_PASSWORD}@localhost:3306/tsen_db_prod"

# Security Keys
JWT_SECRET=$JWT_SECRET
SESSION_SECRET=$SESSION_SECRET

# CORS (프로덕션에서는 실제 도메인으로 변경 필요)
CORS_ORIGIN=https://your-domain.com

# Logging
LOG_LEVEL=info
EOF

# 파일 권한 설정 (소유자만 읽기/쓰기)
chmod 600 .env.production

echo ".env.production file created with secure permissions (600)"
echo "Please update CORS_ORIGIN with your actual domain"
