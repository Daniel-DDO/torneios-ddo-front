export interface LinhaClassificacaoGrupo {
  participacaoId: string;
  jogadorClubeId: string;
  grupo: string;
  posicaoGrupo: number;
  posicaoGeral: number | null;
  nomeJogador: string;
  nomeClube: string;
  imagemClube?: string;
  pontos: number;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  saldoGols: number;
  aproveitamento: number;
  zonaNome: string;
  zonaCor: string;
}

export interface PartidaGrupo {
  id: string;
  rodada: number;
  mandanteId: string;
  mandanteNome: string;
  mandanteClube: string;
  visitanteId: string;
  visitanteNome: string;
  visitanteClube: string;
  golsMandante: number | null;
  golsVisitante: number | null;
  realizada: boolean;
  wo: boolean;
  anulada: boolean;
}

export interface Grupo {
  nome: string;
  classificacao: LinhaClassificacaoGrupo[];
  partidas: PartidaGrupo[];
}

export interface FaseGrupos {
  faseId: string;
  temJogoVolta: boolean;
  gruposConfigurados: boolean;
  partidasGeradas: boolean;
  grupos: Grupo[];
}

export interface ResultadoGrupoPayload {
  golsMandante: number;
  golsVisitante: number;
  wo: boolean;
  cartoesAmarelosMandante: number;
  cartoesVermelhosMandante: number;
  cartoesAmarelosVisitante: number;
  cartoesVermelhosVisitante: number;
}
