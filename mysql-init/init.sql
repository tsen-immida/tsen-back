-- MySQL 초기화 스크립트
-- 데이터베이스 초기 설정

-- UTF8 설정
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- 타임존 설정
SET time_zone = '+09:00';

-- 추가 사용자 생성 (필요시)
-- CREATE USER IF NOT EXISTS 'app_user'@'%' IDENTIFIED BY 'app_password';
-- GRANT ALL PRIVILEGES ON tsen_db.* TO 'app_user'@'%';
-- FLUSH PRIVILEGES;

-- 데이터베이스 확인
SHOW DATABASES;
USE tsen_db;
SHOW TABLES;
