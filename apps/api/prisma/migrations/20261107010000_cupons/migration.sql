-- CreateTable
CREATE TABLE `cupom_fiscal` (
    `id_cupom` INTEGER NOT NULL AUTO_INCREMENT,
    `id_usuario` INTEGER NOT NULL,
    `chave` CHAR(44) NOT NULL,
    `emitente` VARCHAR(200) NOT NULL,
    `cnpj` CHAR(14) NOT NULL,
    `uf` CHAR(2) NOT NULL,
    `data_emissao` DATETIME(0) NOT NULL,
    `valor_total` DECIMAL(12, 2) NOT NULL,
    `ajuste` DECIMAL(12, 2) NOT NULL,
    `data_importacao` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `cupom_fiscal_id_usuario_data_emissao_idx`(`id_usuario`, `data_emissao`),
    UNIQUE INDEX `cupom_fiscal_id_usuario_chave_key`(`id_usuario`, `chave`),
    PRIMARY KEY (`id_cupom`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `item_cupom` (
    `id_item` INTEGER NOT NULL AUTO_INCREMENT,
    `id_cupom` INTEGER NOT NULL,
    `numero` INTEGER NOT NULL,
    `descricao` VARCHAR(250) NOT NULL,
    `ncm` VARCHAR(8) NULL,
    `quantidade` DECIMAL(15, 4) NOT NULL,
    `unidade` VARCHAR(10) NOT NULL,
    `valor` DECIMAL(12, 2) NOT NULL,
    `contabiliza` BOOLEAN NOT NULL DEFAULT true,
    `categoria` VARCHAR(30) NOT NULL,
    `origem_classificacao` VARCHAR(30) NOT NULL,
    `confianca` VARCHAR(10) NOT NULL,

    INDEX `item_cupom_categoria_idx`(`categoria`),
    UNIQUE INDEX `item_cupom_id_cupom_numero_key`(`id_cupom`, `numero`),
    PRIMARY KEY (`id_item`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `cupom_fiscal` ADD CONSTRAINT `cupom_fiscal_id_usuario_fkey` FOREIGN KEY (`id_usuario`) REFERENCES `usuario`(`id_usuario`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `item_cupom` ADD CONSTRAINT `item_cupom_id_cupom_fkey` FOREIGN KEY (`id_cupom`) REFERENCES `cupom_fiscal`(`id_cupom`) ON DELETE CASCADE ON UPDATE CASCADE;

