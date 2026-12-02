import jwt from 'jsonwebtoken';
import { routeId } from '../shared/validation.js';
import { publicUser } from '../modules/auth/user.select.js';

export function createAuthenticate({ db, config }) {
  return async function authenticate(req, res, next) {
    let id;
    try {
      const match = /^Bearer (\S+)$/i.exec(req.headers.authorization || '');
      if (!match) throw new Error('Missing token');
      const payload = jwt.verify(match[1], config.SECRET_KEY, { algorithms: ['HS256'] });
      id = routeId.parse(payload.sub);
    } catch (error) {
      res.set('WWW-Authenticate', 'Bearer');
      return res.status(401).json({ detail: 'Token invalido ou expirado' });
    }
    const user = await db.usuario.findUnique({ where: { id_usuario: id }, select: publicUser });
    if (!user?.ativo) return res.status(401).set('WWW-Authenticate', 'Bearer').json({ detail: 'Token invalido ou expirado' });
    req.user = user;
    next();
  }
}
