-- Floorplan Studio — esquema inicial de MySQL
--
-- Uso previsto: crear la base y sus tablas desde DataGrip (o cualquier cliente
-- MySQL) en un servidor de desarrollo vacío, sea local o Azure Database for MySQL.
--
-- Este archivo es una copia legible del DDL. La migración canónica de Prisma
-- está en:
--   apps/api/prisma/migrations/20261110120000_init_users_projects/migration.sql
--   apps/api/prisma/migrations/20261117120000_add_share_links/migration.sql
-- Si este archivo y las migraciones difieren, mandan las migraciones.
--
-- Elige UNA de las dos rutas:
--   A) DataGrip / SQL manual: ejecuta este archivo una sola vez.
--   B) Prisma Migrate: crea solo la base vacía y ejecuta `pnpm db:migrate`.
--      No ejecutes este archivo antes de `prisma migrate deploy`, porque las
--      tablas ya existirían y Prisma detectaría un esquema no registrado.
--
-- Estado: la ruta B es la que se aplicó al servidor de Azure el 12-11-2026.
-- Esta copia manual se mantiene sincronizada con la migración, pero no es la
-- ruta que se ejecutó contra Azure.
--
-- Nombres de tablas: este DDL escribe User, Project, Plan y ShareLink. Si el servidor usa
-- lower_case_table_names = 1 (es el caso del servidor de Azure, valor que solo
-- se puede fijar al crear el servidor), MySQL guarda los nombres en minúsculas
-- (user, project, plan). El valor por defecto depende del sistema operativo
-- (en Windows es 1, en Linux es 0). Prisma funciona en ambos casos, pero los
-- scripts manuales deben usar la capitalización que muestra el servidor.
--
-- No incluyas credenciales reales en este archivo ni en el repositorio.

CREATE DATABASE IF NOT EXISTS `floorplan`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `floorplan`;

SET NAMES utf8mb4;

-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `displayName` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Project` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Project_userId_updatedAt_idx`(`userId`, `updatedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Plan` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `data` JSON NOT NULL,
    `projectId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Plan_projectId_idx`(`projectId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Project` ADD CONSTRAINT `Project_userId_fkey`
    FOREIGN KEY (`userId`) REFERENCES `User`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Plan` ADD CONSTRAINT `Plan_projectId_fkey`
    FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable (enlaces públicos de solo lectura)
CREATE TABLE `ShareLink` (
    `id` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NOT NULL,
    `tokenHash` VARCHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expiresAt` DATETIME(3) NULL,
    `revokedAt` DATETIME(3) NULL,

    UNIQUE INDEX `ShareLink_tokenHash_key`(`tokenHash`),
    INDEX `ShareLink_projectId_idx`(`projectId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ShareLink` ADD CONSTRAINT `ShareLink_projectId_fkey`
    FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;