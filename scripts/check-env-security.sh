#!/bin/bash

# 환경 변수 보안 검증 스크립트
# 프로덕션 배포 전 환경 설정의 보안성을 검사합니다

set -euo pipefail

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}INFO: $1${NC}"; }
log_success() { echo -e "${GREEN}PASS: $1${NC}"; }
log_warning() { echo -e "${YELLOW}WARN: $1${NC}"; }
log_error() { echo -e "${RED}FAIL: $1${NC}"; }

ENV_FILE="${1:-.env.production}"

if [[ ! -f "$ENV_FILE" ]]; then
    log_error "Environment file not found: $ENV_FILE"
    exit 1
fi

echo "Checking security of environment file: $ENV_FILE"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 검사 결과 카운터
PASS_COUNT=0
WARN_COUNT=0
FAIL_COUNT=0

check_pass() {
    log_success "$1"
    ((PASS_COUNT++))
}

check_warn() {
    log_warning "$1"
    ((WARN_COUNT++))
}

check_fail() {
    log_error "$1"
    ((FAIL_COUNT++))
}

# 1. 파일 권한 검사
echo ""
log_info "1. File Permissions"
FILE_PERMS=$(stat -c %a "$ENV_FILE" 2>/dev/null || stat -f %A "$ENV_FILE")
if [[ "$FILE_PERMS" == "600" ]]; then
    check_pass "File permissions are secure (600)"
elif [[ "$FILE_PERMS" == "400" ]]; then
    check_pass "File permissions are secure (400)"
else
    check_fail "File permissions are too open ($FILE_PERMS). Should be 600 or 400"
fi

# 2. NODE_ENV 검사
echo ""
log_info "2. Environment Configuration"
if grep -q "NODE_ENV=production" "$ENV_FILE"; then
    check_pass "NODE_ENV is set to production"
else
    check_fail "NODE_ENV is not set to production"
fi

# 3. 데이터베이스 URL 검사
echo ""
log_info "3. Database Security"
if grep -q "DATABASE_URL=" "$ENV_FILE"; then
    DB_URL=$(grep "DATABASE_URL=" "$ENV_FILE" | head -1 | cut -d'=' -f2- | tr -d '"')
    
    # localhost 확인
    if [[ "$DB_URL" =~ localhost|127\.0\.0\.1 ]]; then
        check_pass "Database is configured for localhost access"
    else
        check_warn "Database is configured for remote access - ensure proper network security"
    fi
    
    # 기본 패스워드 확인
    if [[ "$DB_URL" =~ password|123456|admin|root ]]; then
        check_fail "Database URL contains weak password"
    else
        check_pass "Database URL does not contain common weak passwords"
    fi
else
    check_fail "DATABASE_URL is not configured"
fi

# 4. JWT Secret 검사
echo ""
log_info "4. JWT Security"
if grep -q "JWT_SECRET=" "$ENV_FILE"; then
    JWT_SECRET=$(grep "JWT_SECRET=" "$ENV_FILE" | head -1 | cut -d'=' -f2- | tr -d '"')
    
    if [[ "$JWT_SECRET" =~ CHANGE_THIS|your-secret|123456 ]]; then
        check_fail "JWT_SECRET contains placeholder or weak value"
    elif [[ ${#JWT_SECRET} -lt 32 ]]; then
        check_warn "JWT_SECRET is shorter than 32 characters (current: ${#JWT_SECRET})"
    else
        check_pass "JWT_SECRET appears to be secure (${#JWT_SECRET} characters)"
    fi
else
    check_fail "JWT_SECRET is not configured"
fi

# 5. Session Secret 검사
echo ""
log_info "5. Session Security"
if grep -q "SESSION_SECRET=" "$ENV_FILE"; then
    SESSION_SECRET=$(grep "SESSION_SECRET=" "$ENV_FILE" | head -1 | cut -d'=' -f2- | tr -d '"')
    
    if [[ "$SESSION_SECRET" =~ CHANGE_THIS|your-secret|123456 ]]; then
        check_fail "SESSION_SECRET contains placeholder or weak value"
    elif [[ ${#SESSION_SECRET} -lt 32 ]]; then
        check_warn "SESSION_SECRET is shorter than 32 characters (current: ${#SESSION_SECRET})"
    else
        check_pass "SESSION_SECRET appears to be secure (${#SESSION_SECRET} characters)"
    fi
else
    check_warn "SESSION_SECRET is not configured (optional but recommended)"
fi

# 6. CORS 설정 검사
echo ""
log_info "6. CORS Configuration"
if grep -q "CORS_ORIGIN=" "$ENV_FILE"; then
    CORS_ORIGIN=$(grep "CORS_ORIGIN=" "$ENV_FILE" | head -1 | cut -d'=' -f2- | tr -d '"')
    
    if [[ "$CORS_ORIGIN" == "*" ]]; then
        check_fail "CORS_ORIGIN is set to wildcard (*) - security risk in production"
    elif [[ "$CORS_ORIGIN" =~ localhost|127\.0\.0\.1 ]]; then
        check_warn "CORS_ORIGIN includes localhost - may not be appropriate for production"
    elif [[ "$CORS_ORIGIN" =~ https:// ]]; then
        check_pass "CORS_ORIGIN is configured with HTTPS domains"
    else
        check_warn "CORS_ORIGIN should use HTTPS in production"
    fi
else
    check_fail "CORS_ORIGIN is not configured"
fi

# 7. 포트 및 호스트 설정 검사
echo ""
log_info "7. Network Configuration"
if grep -q "HOST=0.0.0.0" "$ENV_FILE"; then
    check_pass "HOST is configured to accept all connections"
elif grep -q "HOST=" "$ENV_FILE"; then
    HOST=$(grep "HOST=" "$ENV_FILE" | head -1 | cut -d'=' -f2- | tr -d '"')
    check_warn "HOST is set to '$HOST' - ensure this is intentional"
else
    check_warn "HOST is not explicitly configured"
fi

if grep -q "PORT=" "$ENV_FILE"; then
    PORT=$(grep "PORT=" "$ENV_FILE" | head -1 | cut -d'=' -f2- | tr -d '"')
    if [[ "$PORT" =~ ^[0-9]+$ ]] && [[ "$PORT" -gt 1024 ]] && [[ "$PORT" -lt 65536 ]]; then
        check_pass "PORT is configured appropriately ($PORT)"
    else
        check_warn "PORT value may be inappropriate: $PORT"
    fi
else
    check_fail "PORT is not configured"
fi

# 8. 개발/테스트 관련 설정 검사
echo ""
log_info "8. Development/Debug Settings"
if grep -iq "debug\|dev\|test" "$ENV_FILE"; then
    check_warn "Found development/debug related configuration - review for production"
else
    check_pass "No development/debug settings found"
fi

# 9. 로그 레벨 검사
echo ""
log_info "9. Logging Configuration"
if grep -q "LOG_LEVEL=" "$ENV_FILE"; then
    LOG_LEVEL=$(grep "LOG_LEVEL=" "$ENV_FILE" | head -1 | cut -d'=' -f2- | tr -d '"')
    if [[ "$LOG_LEVEL" =~ ^(error|warn|info)$ ]]; then
        check_pass "LOG_LEVEL is appropriate for production ($LOG_LEVEL)"
    elif [[ "$LOG_LEVEL" =~ ^(debug|trace)$ ]]; then
        check_warn "LOG_LEVEL '$LOG_LEVEL' may be too verbose for production"
    else
        check_warn "LOG_LEVEL '$LOG_LEVEL' is not a standard level"
    fi
else
    check_warn "LOG_LEVEL is not configured"
fi

# 결과 요약
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Security Check Summary:"
echo "  PASSED: $PASS_COUNT"
echo "  WARNINGS: $WARN_COUNT"
echo "  FAILED: $FAIL_COUNT"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if [[ $FAIL_COUNT -gt 0 ]]; then
    echo ""
    log_error "Security issues found! Please fix the failed checks before deploying to production."
    exit 1
elif [[ $WARN_COUNT -gt 0 ]]; then
    echo ""
    log_warning "Some warnings found. Consider reviewing them for production deployment."
    exit 0
else
    echo ""
    log_success "All security checks passed! Environment configuration looks secure."
    exit 0
fi
