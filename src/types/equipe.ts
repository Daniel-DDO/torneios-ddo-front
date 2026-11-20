export interface EquipeResumoDTO {
  id: string;
  nome: string;
  imagem: string | null;
  capitaoId: string;
  capitaoNome: string;
}

export interface ClassificacaoEquipeDTO {
  posicao: number;
  equipeId: string;
  nome: string;
  pontos: number;
  vitorias: number;
  golsPro: number;
  saldoGols: number;
  cartoes: number;
  melhorPosicao: number | null;
}

export interface MembroEquipeDTO {
  equipeId: string;
  participacaoId: string;
  jogadorId: string;
  nome: string;
  clubeNome: string;
  capitao: boolean;
  pontos: number;
  partidasJogadas: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  saldoGols: number;
  posicao: number | null;
}

export interface EquipeTabelaoDTO {
  classificacao: ClassificacaoEquipeDTO;
  membros: MembroEquipeDTO[];
}

export interface CandidatoEquipe {
  participacaoId: string;
  jogadorClubeId: string;
  nomeJogador: string;
  nomeClube: string;
}

// retorno de GET /jogador/busca-rapida?termo=  (confira os nomes dos campos no seu JogadorDTO)
export interface JogadorBuscaDTO {
  id: string;
  nome: string;
  discord?: string | null;
}