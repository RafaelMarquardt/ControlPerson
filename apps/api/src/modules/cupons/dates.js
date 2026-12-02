import { z } from 'zod';
import { fail } from '../../shared/http-error.js';

export function receiptDate(value, chave) {
  if (!z.iso.datetime({ offset: true }).safeParse(value).success) throw fail(422, 'Data de emissão inválida');
  if (`${value.slice(2, 4)}${value.slice(5, 7)}` !== chave.slice(2, 6)) throw fail(422, 'Data de emissão divergente da chave de acesso');
  return new Date(value);
}
