-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(191) NOT NULL,
    `password` VARCHAR(191) NOT NULL,
    `username` VARCHAR(191) NOT NULL,
    `nickname` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `twoFactorEnabled` BOOLEAN NOT NULL DEFAULT false,
    `twoFactorSecret` TEXT NULL,
    `backupCodes` TEXT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    UNIQUE INDEX `users_username_key`(`username`),
    INDEX `users_nickname_idx`(`nickname`),
    INDEX `users_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `oauth_accounts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `provider` VARCHAR(191) NOT NULL,
    `providerId` VARCHAR(191) NOT NULL,
    `accessToken` TEXT NULL,
    `refreshToken` TEXT NULL,
    `email` VARCHAR(191) NULL,
    `name` VARCHAR(191) NULL,
    `picture` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `oauth_accounts_userId_idx`(`userId`),
    UNIQUE INDEX `oauth_accounts_provider_providerId_key`(`provider`, `providerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `game_rooms` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `hostId` INTEGER NOT NULL,
    `roomName` VARCHAR(100) NOT NULL,
    `maxUser` INTEGER NOT NULL DEFAULT 8,
    `isPublic` BOOLEAN NOT NULL DEFAULT true,
    `password` VARCHAR(191) NULL,
    `status` ENUM('WAITING', 'IN_PROGRESS', 'FINISHED', 'CANCELLED') NOT NULL DEFAULT 'WAITING',
    `isClosed` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `game_rooms_hostId_idx`(`hostId`),
    INDEX `game_rooms_isPublic_isClosed_idx`(`isPublic`, `isClosed`),
    INDEX `game_rooms_createdAt_idx`(`createdAt`),
    INDEX `game_rooms_isPublic_isClosed_createdAt_idx`(`isPublic`, `isClosed`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `players` (
    `userId` INTEGER NOT NULL,
    `roomId` INTEGER NOT NULL,
    `isReady` BOOLEAN NOT NULL DEFAULT false,
    `joinedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `players_userId_idx`(`userId`),
    INDEX `players_roomId_idx`(`roomId`),
    INDEX `players_roomId_isReady_idx`(`roomId`, `isReady`),
    INDEX `players_joinedAt_idx`(`joinedAt`),
    PRIMARY KEY (`userId`, `roomId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rounds` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `roomId` INTEGER NOT NULL,
    `player1Id` INTEGER NOT NULL,
    `player2Id` INTEGER NULL,
    `player1Score` INTEGER NULL,
    `player2Score` INTEGER NULL,
    `depth` INTEGER NOT NULL,
    `status` ENUM('PENDING', 'ONGOING', 'FINISHED') NOT NULL DEFAULT 'PENDING',
    `startedAt` DATETIME(3) NULL,
    `finishedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `rounds_roomId_idx`(`roomId`),
    INDEX `rounds_roomId_depth_idx`(`roomId`, `depth`),
    INDEX `rounds_roomId_status_idx`(`roomId`, `status`),
    INDEX `rounds_player1Id_idx`(`player1Id`),
    INDEX `rounds_player2Id_idx`(`player2Id`),
    INDEX `rounds_status_startedAt_idx`(`status`, `startedAt`),
    INDEX `rounds_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_stats` (
    `userId` INTEGER NOT NULL,
    `leftWins` INTEGER NOT NULL DEFAULT 0,
    `leftLosses` INTEGER NOT NULL DEFAULT 0,
    `rightWins` INTEGER NOT NULL DEFAULT 0,
    `rightLosses` INTEGER NOT NULL DEFAULT 0,
    `championships` INTEGER NOT NULL DEFAULT 0,
    `totalGames` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `user_stats_championships_idx`(`championships`),
    INDEX `user_stats_totalGames_idx`(`totalGames`),
    INDEX `user_stats_leftWins_idx`(`leftWins`),
    INDEX `user_stats_rightWins_idx`(`rightWins`),
    INDEX `user_stats_championships_totalGames_idx`(`championships`, `totalGames`),
    PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `game_histories` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `roomId` INTEGER NOT NULL,
    `winnerId` INTEGER NULL,
    `startedAt` DATETIME(3) NOT NULL,
    `finishedAt` DATETIME(3) NULL,
    `duration` INTEGER NULL,
    `totalRounds` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('WAITING', 'IN_PROGRESS', 'FINISHED', 'CANCELLED') NOT NULL DEFAULT 'IN_PROGRESS',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `game_histories_roomId_key`(`roomId`),
    INDEX `game_histories_winnerId_idx`(`winnerId`),
    INDEX `game_histories_status_idx`(`status`),
    INDEX `game_histories_startedAt_idx`(`startedAt`),
    INDEX `game_histories_finishedAt_idx`(`finishedAt`),
    INDEX `game_histories_createdAt_idx`(`createdAt`),
    INDEX `game_histories_status_startedAt_idx`(`status`, `startedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `friends` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `requesterId` INTEGER NOT NULL,
    `receiverId` INTEGER NOT NULL,
    `status` ENUM('PENDING', 'ACCEPTED', 'DECLINED', 'BLOCKED') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `friends_requesterId_idx`(`requesterId`),
    INDEX `friends_receiverId_idx`(`receiverId`),
    INDEX `friends_requesterId_status_idx`(`requesterId`, `status`),
    INDEX `friends_receiverId_status_idx`(`receiverId`, `status`),
    INDEX `friends_status_idx`(`status`),
    INDEX `friends_createdAt_idx`(`createdAt`),
    UNIQUE INDEX `friends_requesterId_receiverId_key`(`requesterId`, `receiverId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `oauth_accounts` ADD CONSTRAINT `oauth_accounts_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `game_rooms` ADD CONSTRAINT `game_rooms_hostId_fkey` FOREIGN KEY (`hostId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `players` ADD CONSTRAINT `players_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `players` ADD CONSTRAINT `players_roomId_fkey` FOREIGN KEY (`roomId`) REFERENCES `game_rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rounds` ADD CONSTRAINT `rounds_roomId_fkey` FOREIGN KEY (`roomId`) REFERENCES `game_rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rounds` ADD CONSTRAINT `rounds_player1Id_roomId_fkey` FOREIGN KEY (`player1Id`, `roomId`) REFERENCES `players`(`userId`, `roomId`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rounds` ADD CONSTRAINT `rounds_player2Id_roomId_fkey` FOREIGN KEY (`player2Id`, `roomId`) REFERENCES `players`(`userId`, `roomId`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_stats` ADD CONSTRAINT `user_stats_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `game_histories` ADD CONSTRAINT `game_histories_roomId_fkey` FOREIGN KEY (`roomId`) REFERENCES `game_rooms`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `game_histories` ADD CONSTRAINT `game_histories_winnerId_fkey` FOREIGN KEY (`winnerId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `friends` ADD CONSTRAINT `friends_requesterId_fkey` FOREIGN KEY (`requesterId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `friends` ADD CONSTRAINT `friends_receiverId_fkey` FOREIGN KEY (`receiverId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
