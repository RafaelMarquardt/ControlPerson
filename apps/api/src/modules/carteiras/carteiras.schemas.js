import { z } from 'zod';
import { nome, descricao } from '../../shared/validation.js';

export const carteiraSchema = z.object({ nome, descricao });
