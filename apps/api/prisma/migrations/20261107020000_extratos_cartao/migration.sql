-- CreateTable
CREATE TABLE `importacao_cartao` (
    `id_importacao` INTEGER NOT NULL AUTO_INCREMENT,
    `id_usuario` INTEGER NOT NULL,
    `id_portador` INTEGER NOT NULL,
    `banco` VARCHAR(30) NOT NULL,
    `nome_arquivo` VARCHAR(180) NOT NULL,
    `referencia` CHAR(7) NOT NULL,
    `total_fatura` DECIMAL(12, 2) NOT NULL,
    `hash` CHAR(64) NOT NULL,
    `criado_em` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `importacao_cartao_id_usuario_criado_em_idx`(`id_usuario`, `criado_em`),
    UNIQUE INDEX `importacao_cartao_id_usuario_id_portador_hash_key`(`id_usuario`, `id_portador`, `hash`),
    PRIMARY KEY (`id_importacao`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `item_extrato_cartao` (
    `id_item` INTEGER NOT NULL AUTO_INCREMENT,
    `id_importacao` INTEGER NOT NULL,
    `numero` INTEGER NOT NULL,
    `data_compra` DATE NOT NULL,
    `descricao` VARCHAR(250) NOT NULL,
    `valor` DECIMAL(12, 2) NOT NULL,
    `natureza` VARCHAR(20) NOT NULL,
    `categoria` VARCHAR(30) NOT NULL,
    `fingerprint` CHAR(64) NOT NULL,
    `possivel_duplicidade` BOOLEAN NOT NULL DEFAULT false,
    `estado` VARCHAR(20) NOT NULL DEFAULT 'pendente',
    `versao` INTEGER NOT NULL DEFAULT 0,
    `id_lancamento` INTEGER NULL,
    `conciliado_em` DATETIME(0) NULL,

    UNIQUE INDEX `item_extrato_cartao_id_lancamento_key`(`id_lancamento`),
    INDEX `item_extrato_cartao_fingerprint_idx`(`fingerprint`),
    INDEX `item_extrato_cartao_id_importacao_estado_idx`(`id_importacao`, `estado`),
    UNIQUE INDEX `item_extrato_cartao_id_importacao_numero_key`(`id_importacao`, `numero`),
    PRIMARY KEY (`id_item`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `importacao_cartao` ADD CONSTRAINT `importacao_cartao_id_usuario_fkey` FOREIGN KEY (`id_usuario`) REFERENCES `usuario`(`id_usuario`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `importacao_cartao` ADD CONSTRAINT `importacao_cartao_id_portador_fkey` FOREIGN KEY (`id_portador`) REFERENCES `portador`(`id_portador`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `item_extrato_cartao` ADD CONSTRAINT `item_extrato_cartao_id_importacao_fkey` FOREIGN KEY (`id_importacao`) REFERENCES `importacao_cartao`(`id_importacao`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `item_extrato_cartao` ADD CONSTRAINT `item_extrato_cartao_id_lancamento_fkey` FOREIGN KEY (`id_lancamento`) REFERENCES `lancamento`(`id_lancamento`) ON DELETE RESTRICT ON UPDATE CASCADE;

