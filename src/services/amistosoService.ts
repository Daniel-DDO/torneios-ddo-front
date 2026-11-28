import { API } from './api';

export const VALOR_PARTICIPACAO_AMISTOSO = 5000;

// ---- Endpoints que dependem de outros módulos (ajuste aqui se o caminho for diferente) ----
const ENDPOINT_BUSCA_JOGADORES = '/jogador/buscar-autocomplete';
const ENDPOINT_BUSCA_CLUBES = '/clube/buscar-autocomplete';

// ---- Tipos ----

export interface AmistosoLado {
  jogadorId: string;
  jogadorNome: string;
  jogadorImagem: string | null;
  clubeId: string;
  clubeNome: string;
  clubeImagem: string | null;
  clubeSigla: string | null;
}

export interface Amistoso {
  id: string;
  mandante: AmistosoLado;
  visitante: AmistosoLado;
  dataHora: string | null;
  realizada: boolean;
  wo: boolean;
  golsMandante: number | null;
  golsVisitante: number | null;
  cartoesAmarelosMandante: number;
  cartoesVermelhosMandante: number;
  cartoesAmarelosVisitante: number;
  cartoesVermelhosVisitante: number;
  receitaMandante: number;
  receitaVisitante: number;
  linkPartida: string | null;
  criadoEm: string;
  registradoEm: string | null;
}

export interface AmistosoEstatistica {
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsMarcados: number;
  golsSofridos: number;
  cartoesAmarelos: number;
  cartoesVermelhos: number;
}

export interface PaginaAmistosos {
  itens: Amistoso[];
  paginaAtual: number;
  totalPaginas: number;
  totalElementos: number;
  ultima: boolean;
}

export interface CriarAmistosoPayload {
  jogadorMandanteId: string;
  clubeMandanteId: string;
  jogadorVisitanteId: string;
  clubeVisitanteId: string;
  dataHora: string | null;
}

export interface RegistrarResultadoAmistosoPayload {
  golsMandante: number;
  golsVisitante: number;
  wo: boolean;
  cartoesAmarelosMandante: number;
  cartoesVermelhosMandante: number;
  cartoesAmarelosVisitante: number;
  cartoesVermelhosVisitante: number;
  linkPartida: string | null;
}

// Opção genérica usada pelos seletores de jogador e de clube
export interface OpcaoSeletor {
  id: string;
  titulo: string;
  subtitulo?: string;
  imagem?: string | null;
}

// ---- Normalização ----

// O PaginacaoDTO do backend pode ter nomes de campo diferentes; aqui aceitamos os mais comuns.
const normalizarPagina = (data: any): PaginaAmistosos => {
  const itens: Amistoso[] =
    data?.conteudo ?? data?.content ?? data?.itens ?? data?.items ?? data?.dados ?? [];

  const paginaAtual: number = data?.paginaAtual ?? data?.pagina ?? data?.number ?? 0;
  const totalPaginas: number = data?.totalPaginas ?? data?.totalPages ?? 1;
  const totalElementos: number = data?.totalElementos ?? data?.totalElements ?? itens.length;
  const ultima: boolean = data?.ultima ?? data?.last ?? data?.isLast ?? paginaAtual >= totalPaginas - 1;

  return { itens, paginaAtual, totalPaginas, totalElementos, ultima };
};

export const extrairMensagemErro = (err: any, padrao: string): string => {
  const data = err?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.message) return data.message;
  if (data?.mensagem) return data.mensagem;
  if (data?.error) return data.error;
  return padrao;
};

// ---- Consultas ----

export const buscarAmistososDoJogador = async (
  jogadorId: string,
  realizada: boolean,
  pagina: number,
  tamanho = 10
): Promise<PaginaAmistosos> => {
  const response = await API.get(`/amistosos/jogador/${jogadorId}`, {
    params: { realizada, pagina, tamanho },
  });
  return normalizarPagina(response.data);
};

export const buscarEstatisticasAmistoso = async (jogadorId: string): Promise<AmistosoEstatistica> => {
  const response = await API.get(`/amistosos/jogador/${jogadorId}/estatisticas`);
  return response.data;
};

// realizada = null lista todos
export const listarAmistosos = async (
  realizada: boolean | null,
  pagina: number,
  tamanho = 10
): Promise<PaginaAmistosos> => {
  const params: Record<string, unknown> = { pagina, tamanho };
  if (realizada !== null) params.realizada = realizada;
  const response = await API.get('/amistosos', { params });
  return normalizarPagina(response.data);
};

// ---- Ações ----

export const criarAmistoso = async (payload: CriarAmistosoPayload): Promise<Amistoso> => {
  const response = await API.post('/amistosos', payload);
  return response.data;
};

export const registrarResultadoAmistoso = async (
  id: string,
  payload: RegistrarResultadoAmistosoPayload
): Promise<Amistoso> => {
  const response = await API.put(`/amistosos/${id}/resultado`, payload);
  return response.data;
};

// ---- Autocompletes dos seletores ----

export const buscarJogadoresParaAmistoso = async (termo: string): Promise<OpcaoSeletor[]> => {
  const response = await API.get(`${ENDPOINT_BUSCA_JOGADORES}?termo=${encodeURIComponent(termo)}`);
  if (!Array.isArray(response.data)) return [];
  return response.data.map((j: any) => ({
    id: j.id,
    titulo: j.nome,
    subtitulo: j.discord ? `@${j.discord}` : undefined,
    imagem: j.imagem ?? null,
  }));
};

export const buscarClubesParaAmistoso = async (termo: string): Promise<OpcaoSeletor[]> => {
  const response = await API.get(`${ENDPOINT_BUSCA_CLUBES}?termo=${encodeURIComponent(termo)}`);
  if (!Array.isArray(response.data)) return [];
  return response.data.map((c: any) => ({
    id: c.id,
    titulo: c.nome,
    subtitulo: c.sigla ?? undefined,
    imagem: c.imagem ?? null,
  }));
};