-- CreateTable
CREATE TABLE `usuario` (
    `id_usuario` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(100) NOT NULL,
    `email` VARCHAR(120) NOT NULL,
    `senha_hash` VARCHAR(255) NOT NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,
    `data_criacao` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `usuario_email_key`(`email`),
    PRIMARY KEY (`id_usuario`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `carteira` (
    `id_carteira` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(100) NOT NULL,
    `descricao` TEXT NULL,
    `id_usuario_admin` INTEGER NOT NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,
    `data_criacao` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `carteira_id_usuario_admin_idx`(`id_usuario_admin`),
    PRIMARY KEY (`id_carteira`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `portador` (
    `id_portador` INTEGER NOT NULL AUTO_INCREMENT,
    `id_carteira` INTEGER NOT NULL,
    `nome` VARCHAR(100) NOT NULL,
    `tipo` ENUM('dinheiro', 'conta', 'cartao_credito', 'pix') NOT NULL,
    `descricao` TEXT NULL,
    `saldo_inicial` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `ativo` BOOLEAN NOT NULL DEFAULT true,

    INDEX `portador_id_carteira_idx`(`id_carteira`),
    PRIMARY KEY (`id_portador`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `analitica` (
    `id_analitica` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(100) NOT NULL,

    PRIMARY KEY (`id_analitica`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `lancamento` (
    `id_lancamento` INTEGER NOT NULL AUTO_INCREMENT,
    `id_portador` INTEGER NOT NULL,
    `id_analitica` INTEGER NOT NULL,
    `valor` DECIMAL(12, 2) NOT NULL,
    `tipo` ENUM('entrada', 'saida') NOT NULL,
    `descricao` TEXT NULL,
    `data_lancamento` DATE NOT NULL,
    `pago` BOOLEAN NOT NULL DEFAULT false,
    `data_pagamento` DATE NULL,

    INDEX `lancamento_id_portador_data_lancamento_idx`(`id_portador`, `data_lancamento`),
    INDEX `lancamento_id_analitica_idx`(`id_analitica`),
    PRIMARY KEY (`id_lancamento`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `carteira` ADD CONSTRAINT `carteira_id_usuario_admin_fkey` FOREIGN KEY (`id_usuario_admin`) REFERENCES `usuario`(`id_usuario`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `portador` ADD CONSTRAINT `portador_id_carteira_fkey` FOREIGN KEY (`id_carteira`) REFERENCES `carteira`(`id_carteira`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lancamento` ADD CONSTRAINT `lancamento_id_portador_fkey` FOREIGN KEY (`id_portador`) REFERENCES `portador`(`id_portador`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lancamento` ADD CONSTRAINT `lancamento_id_analitica_fkey` FOREIGN KEY (`id_analitica`) REFERENCES `analitica`(`id_analitica`) ON DELETE RESTRICT ON UPDATE CASCADE;

