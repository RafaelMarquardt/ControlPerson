import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { signupSchema, loginSchema } from './auth.schemas.js';
import { publicUser } from './user.select.js';
import { fail } from '../../shared/http-error.js';

export function createAuthRouter({ db, config }) {
  const router = Router();
  const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { detail: 'Muitas tentativas. Tente novamente mais tarde.' } });
  router.use(authLimit);
  router.post('/signup', async (req, res) => {
    const input = signupSchema.parse(req.body);
    const user = await db.usuario.create({ data: {
      nome: input.nome, email: input.email, senha_hash: await bcrypt.hash(input.senha, 12),
    }, select: publicUser });
    res.status(201).json(user);
  });
  router.post('/login', async (req, res) => {
    const input = loginSchema.parse(req.body);
    const user = await db.usuario.findUnique({ where: { email: input.email } });
    if (!user || !user.ativo || !await bcrypt.compare(input.senha, user.senha_hash)) throw fail(401, 'Credenciais invalidas');
    const token = jwt.sign({}, config.SECRET_KEY, {
      algorithm: 'HS256', subject: String(user.id_usuario), expiresIn: config.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    });
    res.json({ access_token: token, token_type: 'bearer' });
  });
  return router;
}
