import { api } from "../lib/api";

export type Carteira = {
  id: number;
  nome: string;
  ativo: boolean;
};

export async function listarCarteiras(): Promise<Carteira[]> {
  const { data } = await api.get("/carteiras");
  return data;
}

export async function criarCarteira(payload: { nome: string }) {
  const { data } = await api.post("/carteiras", payload);
  return data;
}
