import type { AxiosError } from 'axios';

type CorpoErro = string | { error?: string; message?: string } | undefined;

export function extrairErro(err: unknown, padrao: string): string {
  const corpo = (err as AxiosError<CorpoErro>)?.response?.data;
  if (typeof corpo === 'string' && corpo.trim()) return corpo;
  if (corpo && typeof corpo === 'object') {
    if (corpo.error) return corpo.error;
    if (corpo.message) return corpo.message;
  }
  return padrao;
}