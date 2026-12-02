import { api } from "../../../shared/api/client";

export type Carteira = {
  id_carteira: number;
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
