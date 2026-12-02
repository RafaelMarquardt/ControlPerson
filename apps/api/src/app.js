import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createAuthenticate } from './middleware/authenticate.js';
import { errorHandler } from './middleware/error-handler.js';
import { fail } from './shared/http-error.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createCarteirasRouter } from './modules/carteiras/carteiras.routes.js';
import { createPortadoresRouter } from './modules/portadores/portadores.routes.js';
import { createLancamentosRouter } from './modules/lancamentos/lancamentos.routes.js';
import { createCuponsRouter } from './modules/cupons/cupons.routes.js';
import { createExtratosRouter } from './modules/extratos/extratos.routes.js';

export function createApp({ db, config, staticDir }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(helmet({ contentSecurityPolicy: { directives: { imgSrc: ["'self'", 'data:', 'blob:'] } } }));
  app.use(cors({ origin: config.origins }));
  app.use(['/cupons', '/api/cupons', '/extratos', '/api/extratos'], express.json({ limit: '2mb' }));
  app.use(express.json({ limit: '100kb' }));
  app.use((req, _res, next) => {
    if (req.url === '/api' || req.url.startsWith('/api/') || req.url.startsWith('/api?')) req.url = req.url.slice(4) || '/';
    next();
  });
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  const authenticate = createAuthenticate({ db, config });
  app.use('/auth', createAuthRouter({ db, config }));
  app.use('/carteiras', authenticate, createCarteirasRouter({ db }));
  app.use('/portadores', authenticate, createPortadoresRouter({ db }));
  app.use('/lancamentos', authenticate, createLancamentosRouter({ db }));
  app.use('/cupons', authenticate, createCuponsRouter({ db, config }));
  app.use('/extratos', authenticate, createExtratosRouter({ db, config }));
  app.use(['/auth', '/carteiras', '/portadores', '/lancamentos', '/cupons', '/extratos'], (_req, _res, next) => next(fail(404, 'Rota nao encontrada')));
  app.use((req, _res, next) => {
    if (/^\/api(?:\/|\?|$)/.test(req.originalUrl)) return next(fail(404, 'Rota nao encontrada'));
    next();
  });
  if (staticDir) {
    app.use(express.static(staticDir));
    app.get('/{*path}', (_req, res, next) => res.sendFile('index.html', { root: staticDir }, error => error && next(error)));
  }
  app.use((_req, _res, next) => next(fail(404, 'Rota nao encontrada')));
  app.use(errorHandler);
  return app;
}
