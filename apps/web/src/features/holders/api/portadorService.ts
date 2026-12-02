import { api } from "../../../shared/api/client";

export type Portador = {
  id_portador: number;
  id_carteira: number;
  nome: string;
  tipo: 'dinheiro' | 'conta' | 'cartao_credito' | 'pix';
  descricao?: string | null;
  saldo_inicial: number;
  ativo: boolean;
};

export async function listarPortadores(): Promise<Portador[]> {
  const { data } = await api.get("/portadores");
  return data;
}

export async function criarPortador(payload: Omit<Portador, 'id_portador' | 'ativo'>): Promise<Portador> {
  const { data } = await api.post("/portadores", payload);
  return data;
}
