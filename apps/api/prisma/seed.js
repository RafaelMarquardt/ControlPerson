import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { loadConfig } from '../src/config/env.js';
import { createDatabase } from '../src/database/prisma.js';
import { signupSchema } from '../src/modules/auth/auth.schemas.js';

let db;
try {
  const config = loadConfig();
  const result = signupSchema.safeParse({
    nome: process.env.INITIAL_USER_NAME,
    email: process.env.INITIAL_USER_EMAIL,
    senha: process.env.INITIAL_USER_PASSWORD,
  });
  if (!result.success) throw new Error('Configure INITIAL_USER_NAME, INITIAL_USER_EMAIL e INITIAL_USER_PASSWORD no ambiente da API.');
  if (config.DATABASE_URL.includes('ALTERE_A_SENHA')) throw new Error('Configure DATABASE_URL com as credenciais reais do MySQL antes de cadastrar o usuario.');
  db = createDatabase(config.DATABASE_URL);
  const input = result.data;
  const user = await db.usuario.upsert({
    where: { email: input.email },
    update: {},
    create: { nome: input.nome, email: input.email, senha_hash: await bcrypt.hash(input.senha, 12) },
    select: { email: true, ativo: true },
  });
  console.log(user.ativo ? 'Usuario inicial disponivel. Contas existentes e suas senhas foram preservadas.' : 'O usuario ja existe e esta inativo. Nenhuma alteracao foi realizada.');
} catch (error) {
  console.error(error.message?.startsWith('Configure ') ? error.message : 'Nao foi possivel preparar o usuario inicial. Confira a conexao MySQL e aplique as migrations antes do seed.');
  process.exitCode = 1;
} finally {
  if (db) await db.$disconnect();
}
