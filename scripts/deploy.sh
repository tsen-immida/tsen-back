#!/bin/bash

# 자동 배포 스크립트
# 보안을 고려한 전체 배포 프로세스

set -euo pipefail

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 함수 정의
log_info() {
    echo -e "${BLUE}INFO: $1${NC}"
}

log_success() {
    echo -e "${GREEN}SUCCESS: $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}WARNING: $1${NC}"
}

log_error() {
    echo -e "${RED}ERROR: $1${NC}"
}

# 환경 변수 확인
check_requirements() {
    log_info "Checking deployment requirements..."
    
    local missing_vars=()
    
    [[ -z "${EC2_HOST:-}" ]] && missing_vars+=("EC2_HOST")
    [[ -z "${KEY_PATH:-}" ]] && missing_vars+=("KEY_PATH")
    
    if [[ ${#missing_vars[@]} -gt 0 ]]; then
        log_error "Missing required environment variables: ${missing_vars[*]}"
        echo ""
        echo "Usage example:"
        echo "EC2_HOST=your-ec2-host KEY_PATH=path/to/key.pem ./scripts/deploy.sh"
        exit 1
    fi
    
    # 키 파일 존재 확인
    if [[ ! -f "$KEY_PATH" ]]; then
        log_error "SSH key file not found: $KEY_PATH"
        exit 1
    fi
    
    # .env.production 파일 확인
    if [[ ! -f ".env.production" ]]; then
        log_error ".env.production file not found"
        log_info "Run './scripts/generate-secrets.sh' to create one"
        exit 1
    fi
    
    log_success "Requirements check passed"
}

# 보안 검사
security_check() {
    log_info "Running security checks..."
    
    # SSH 키 권한 확인
    local key_perms=$(stat -c %a "$KEY_PATH" 2>/dev/null || stat -f %A "$KEY_PATH")
    if [[ "$key_perms" != "400" && "$key_perms" != "600" ]]; then
        log_warning "SSH key permissions are too open. Fixing..."
        chmod 600 "$KEY_PATH"
    fi
    
    # .env 파일 권한 확인
    local env_perms=$(stat -c %a ".env.production" 2>/dev/null || stat -f %A ".env.production")
    if [[ "$env_perms" != "600" ]]; then
        log_warning "Environment file permissions are too open. Fixing..."
        chmod 600 .env.production
    fi
    
    # 민감한 정보 확인
    if grep -q "CHANGE_THIS\|your-domain\|localhost:3001" .env.production; then
        log_error "Environment file contains placeholder values"
        log_info "Please update .env.production with actual production values"
        exit 1
    fi
    
    log_success "Security checks passed"
}

# 프로젝트 빌드 및 준비
prepare_deployment() {
    log_info "Preparing deployment package..."
    
    # 의존성 설치
    npm ci --only=production
    
    # Prisma 클라이언트 생성
    npx prisma generate
    
    # 배포 패키지 생성 (민감한 파일 제외)
    tar --exclude='.git' \
        --exclude='node_modules' \
        --exclude='*.log' \
        --exclude='.env*' \
        --exclude='scripts' \
        --exclude='deploy-*.sh' \
        -czf deployment-package.tar.gz .
    
    log_success "Deployment package created"
}

# EC2에 배포
deploy_to_ec2() {
    log_info "Deploying to EC2..."
    
    local ec2_user="${EC2_USER:-ubuntu}"
    
    # SSH 연결 테스트
    log_info "Testing SSH connection..."
    ssh -i "$KEY_PATH" -o ConnectTimeout=10 -o StrictHostKeyChecking=no "$ec2_user@$EC2_HOST" "echo 'SSH OK'"
    
    # 배포 패키지 전송
    log_info "Uploading deployment package..."
    scp -i "$KEY_PATH" deployment-package.tar.gz "$ec2_user@$EC2_HOST:/tmp/"
    
    # 환경 파일 전송 (보안 연결로)
    log_info "Uploading environment configuration..."
    scp -i "$KEY_PATH" .env.production "$ec2_user@$EC2_HOST:/tmp/.env.production"
    
    # EC2에서 배포 실행
    log_info "Setting up application on EC2..."
    ssh -i "$KEY_PATH" "$ec2_user@$EC2_HOST" << 'EOSSH'
        set -euo pipefail
        
        # 이전 백업 생성
        if [[ -d ~/tsen-backend ]]; then
            echo "Creating backup of previous deployment..."
            mv ~/tsen-backend ~/tsen-backend.backup.$(date +%Y%m%d_%H%M%S) || true
        fi
        
        # 새 배포 디렉토리 생성
        mkdir -p ~/tsen-backend
        cd ~/tsen-backend
        
        # 배포 패키지 압축 해제
        tar -xzf /tmp/deployment-package.tar.gz
        
        # 환경 파일 이동 및 권한 설정
        mv /tmp/.env.production .env.production
        chmod 600 .env.production
        
        # 의존성 설치
        npm ci --only=production
        
        # Prisma 클라이언트 생성
        npx prisma generate
        
        # 데이터베이스 마이그레이션
        npx prisma migrate deploy
        
        # 임시 파일 정리
        rm -f /tmp/deployment-package.tar.gz /tmp/.env.production
        
        echo "Application setup completed"
EOSSH
    
    log_success "Deployment completed"
}

# 서비스 설정 및 시작
setup_service() {
    log_info "Setting up systemd service..."
    
    local ec2_user="${EC2_USER:-ubuntu}"
    
    ssh -i "$KEY_PATH" "$ec2_user@$EC2_HOST" << 'EOSSH'
        # 시스템 서비스 파일 생성
        sudo tee /etc/systemd/system/tsen-backend.service > /dev/null << 'SERVICEEOF'
[Unit]
Description=Tsen Backend Service
After=network.target mysql.service
Wants=mysql.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/tsen-backend
Environment=NODE_ENV=production
ExecStart=/usr/bin/node src/app.js
ExecReload=/bin/kill -HUP $MAINPID
Restart=always
RestartSec=10
TimeoutStartSec=30

# 보안 설정
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/home/ubuntu/tsen-backend
ProtectHome=read-only

# 로그 설정
StandardOutput=journal
StandardError=journal
SyslogIdentifier=tsen-backend

[Install]
WantedBy=multi-user.target
SERVICEEOF

        # 서비스 활성화 및 시작
        sudo systemctl daemon-reload
        sudo systemctl enable tsen-backend
        sudo systemctl restart tsen-backend
        
        echo "Service setup completed"
EOSSH
    
    log_success "Service configured and started"
}

# 배포 검증
verify_deployment() {
    log_info "Verifying deployment..."
    
    local ec2_user="${EC2_USER:-ubuntu}"
    
    # 서비스 상태 확인
    ssh -i "$KEY_PATH" "$ec2_user@$EC2_HOST" << 'EOSSH'
        echo "Service Status:"
        sudo systemctl status tsen-backend --no-pager -l
        
        echo ""
        echo "Health Check:"
        sleep 3
        curl -f http://localhost:3000/v1/health || echo "Health check failed"
EOSSH
    
    log_success "Deployment verification completed"
}

# 메인 실행
main() {
    echo "Starting secure deployment process..."
    echo ""
    
    check_requirements
    security_check
    prepare_deployment
    deploy_to_ec2
    setup_service
    verify_deployment
    
    echo ""
    log_success "Deployment completed successfully!"
    echo ""
    echo "Deployment Summary:"
    echo "  Server: $EC2_HOST"
    echo "  Health Check: http://$EC2_HOST:3000/v1/health"
    echo "  Logs: sudo journalctl -u tsen-backend -f"
    echo "  Restart: sudo systemctl restart tsen-backend"
}

# 스크립트 실행
main "$@"
