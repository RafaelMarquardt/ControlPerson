import { fail } from './http-error.js';

export function cents(value, allowNegative = false) {
  if (typeof value !== 'string' || !(allowNegative ? /^-?\d{1,10}(\.\d{1,2})?$/ : /^\d{1,10}(\.\d{1,2})?$/).test(value)) throw fail(422, 'Valor monetário inválido');
  const negative = value.startsWith('-');
  const [integer, fraction = ''] = value.replace('-', '').split('.');
  return (Number(integer) * 100 + Number(fraction.padEnd(2, '0'))) * (negative ? -1 : 1);
}
export function decimal(value) {
  if (!Number.isSafeInteger(value) || Math.abs(value) > 999999999999) throw fail(422, 'Valor monetário fora do limite');
  const absolute = Math.abs(value);
  return `${value < 0 ? '-' : ''}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`;
}
