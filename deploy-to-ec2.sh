#!/bin/bash

# EC2 배포 스크립트
# 사용법: ./deploy-to-ec2.sh [환경]
# 예시: ./deploy-to-ec2.sh production

set -euo pipefail  # 더 엄격한 오류 처리

# 환경 변수 확인 (보안상 하드코딩 제거)
if [[ -z "${EC2_HOST:-}" ]]; then
    echo "ERROR: EC2_HOST environment variable is required"
    echo "Usage: EC2_HOST=your-ec2-host KEY_PATH=path/to/key.pem ./deploy-to-ec2.sh"
    exit 1
fi

if [[ -z "${KEY_PATH:-}" ]]; then
    echo "ERROR: KEY_PATH environment variable is required"
    echo "Usage: EC2_HOST=your-ec2-host KEY_PATH=path/to/key.pem ./deploy-to-ec2.sh"
    exit 1
fi

# 키 파일 권한 확인
if [[ ! -f "$KEY_PATH" ]]; then
    echo "ERROR: Key file not found at $KEY_PATH"
    exit 1
fi

# 키 파일 권한이 너무 개방적인지 확인
KEY_PERMS=$(stat -c %a "$KEY_PATH" 2>/dev/null || stat -f %A "$KEY_PATH")
if [[ "$KEY_PERMS" != "400" && "$KEY_PERMS" != "600" ]]; then
    echo "Warning: SSH key permissions are too open. Fixing..."
    chmod 600 "$KEY_PATH"
fi

ENVIRONMENT="${1:-production}"
EC2_USER="${EC2_USER:-ubuntu}"

echo "Starting deployment to EC2..."
echo "Target: $EC2_USER@$EC2_HOST"
echo "Using key: $KEY_PATH"
echo "Environment: $ENVIRONMENT"

# SSH 연결 테스트
echo "Testing SSH connection..."
if ! ssh -i "$KEY_PATH" -o ConnectTimeout=10 -o StrictHostKeyChecking=no "$EC2_USER@$EC2_HOST" "echo 'SSH connection successful'"; then
    echo "SSH connection failed. Please check your EC2_HOST and KEY_PATH."
    exit 1
fi

# 1. EC2 서버에 필요한 패키지 설치 및 설정
echo "Setting up EC2 server..."
ssh -i "$KEY_PATH" -o StrictHostKeyChecking=no "$EC2_USER@$EC2_HOST" << 'ENDSSH'
    # 에러 발생시 즉시 종료
    set -euo pipefail
    
    # 시스템 업데이트
    echo "Updating system packages..."
    sudo apt-get update -qq
    
    # 보안 업데이트 설치
    echo "Installing security updates..."
    sudo apt-get upgrade -y -qq
    
    # 필수 패키지 설치
    echo "Installing essential packages..."
    sudo apt-get install -y -qq curl wget unzip fail2ban ufw

    # UFW 방화벽 설정
    if ! sudo ufw status | grep -q "Status: active"; then
        echo "Setting up UFW firewall..."
        sudo ufw default deny incoming
        sudo ufw default allow outgoing
        sudo ufw allow ssh
        sudo ufw allow 3000/tcp
        sudo ufw --force enable
    fi

    # Fail2Ban 설정 (SSH 보호)
    if [[ ! -f /etc/fail2ban/jail.local ]]; then
        echo "Setting up Fail2Ban..."
        sudo tee /etc/fail2ban/jail.local > /dev/null << 'F2BEOF'
[DEFAULT]
bantime = 1800
findtime = 600
maxretry = 3

[sshd]
enabled = true
port = ssh
logpath = /var/log/auth.log
maxretry = 3
F2BEOF
        sudo systemctl restart fail2ban
        sudo systemctl enable fail2ban
    fi

    # Node.js 설치 (LTS 버전)
    if ! command -v node &> /dev/null; then
        echo "Installing Node.js LTS..."
        curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
        sudo apt-get install -y nodejs
    fi

    # MySQL 설치 (보안 설정 포함)
    if ! command -v mysql &> /dev/null; then
        echo "Installing MySQL..."
        sudo apt-get install -y mysql-server
        sudo systemctl start mysql
        sudo systemctl enable mysql
        
        # MySQL 보안 설정
        sudo mysql -e "DELETE FROM mysql.user WHERE User='';"
        sudo mysql -e "DELETE FROM mysql.user WHERE User='root' AND Host NOT IN ('localhost', '127.0.0.1', '::1');"
        sudo mysql -e "DROP DATABASE IF EXISTS test;"
        sudo mysql -e "DELETE FROM mysql.db WHERE Db='test' OR Db='test\\_%';"
        sudo mysql -e "FLUSH PRIVILEGES;"
    fi

    # 프로젝트 디렉토리 생성 (적절한 권한 설정)
    mkdir -p ~/tsen-backend
    chmod 755 ~/tsen-backend
    cd ~/tsen-backend

    echo "EC2 setup completed"
ENDSSH

echo "EC2 server setup completed"
echo ""
echo "Security Setup Summary:"
echo "  - UFW firewall enabled (SSH + Port 3000)"
echo "  - Fail2Ban configured for SSH protection"
echo "  - MySQL security hardening applied"
echo "  - System packages updated"
echo ""
echo "Next steps:"
echo "  1. Upload your application files"
echo "  2. Configure environment variables securely"
echo "  3. Set up SSL/TLS certificates (recommended)"
