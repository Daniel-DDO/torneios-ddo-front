import { useMemo, useState, type CSSProperties } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Swords,
  BrainCircuit,
  ChevronLeft,
  Crown,
  Target,
  Activity,
  TrendingUp,
  History,
  Ban,
  Home,
  Plane,
  Sparkles,
  Flame,
  AlertTriangle,
  Trophy,
  Shield,
  Scale,
  Zap,
  Medal
} from 'lucide-react';
import { API } from '../services/api';
import '../styles/TorneiosPage.css';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAppContext } from '../context/AppContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer, Legend } from 'recharts';
import { ComparacaoExtras } from '../components/ComparacaoExtras';

/* ============================================================
 * Tipos
 * ============================================================ */

interface CasaForaStats {
  jogadorId: string;
  nome: string;
  discord: string;
  imagem: string | null;
  vClubeCasa: number;
  eClubeCasa: number;
  dClubeCasa: number;
  vSelecaoCasa: number;
  eSelecaoCasa: number;
  dSelecaoCasa: number;
  vClubeFora: number;
  eClubeFora: number;
  dClubeFora: number;
  vSelecaoFora: number;
  eSelecaoFora: number;
  dSelecaoFora: number;
  golsMarcadosCasa: number;
  golsSofridosCasa: number;
  golsMarcadosFora: number;
  golsSofridosFora: number;
}

interface EstiloJogador {
  jogadorId: string;
  partidasConsideradas: number;
  mediaGolsMarcadosPorJogo: number;
  mediaGolsSofridosPorJogo: number;
  mediaEstrelasClubes: number;
  mediaGolsMarcadosGlobal: number;
  mediaGolsSofridosGlobal: number;
  mediaEstrelasGlobal: number;
  estiloProvavel: string;
  caracteristicas: string[];
}

interface FormaRecente {
  ultimosResultados: string[];
  pontuacaoForma: number;
  tendencia: string;
}

interface PlayerStats {
  id: string;
  nome: string;
  discord: string;
  imagem: string | null;
  titulos: number;
  finais: number;
  jogos: number;
  vitorias: number;
  golsMarcados: number;
  golsSofridos: number;
  aproveitamento: string;
  saldoVirtual: number;
  pontosCoeficiente: number;
  casaFora: CasaForaStats;
  estilo: EstiloJogador;
  formaRecente: FormaRecente;
}

interface JogadorClubeResumo {
  id: string;
  jogadorId: string;
  jogadorNome: string;
  jogadorImagem: string | null;
  clubeId: string;
  clubeNome: string;
  clubeImagem: string | null;
  clubeSigla: string;
}

interface PartidaHistorico {
  id: string;
  faseId: string;
  rodadaId: string | null;
  numeroRodada: number | null;
  dataHora: string;
  estadio: string | null;
  mandante: JogadorClubeResumo | null;
  visitante: JogadorClubeResumo | null;
  golsMandante: number | null;
  golsVisitante: number | null;
  realizada: boolean;
  wo: boolean;
  houvePenaltis: boolean;
  penaltisMandante: number | null;
  penaltisVisitante: number | null;
  anulada: boolean;
  motivoAnulacao: string | null;
}

interface ResumoConfrontoDireto {
  vitoriasJogador1: number;
  vitoriasJogador2: number;
  empates: number;
}

interface AnaliseComparativa {
  vantagemMandoJogador1: number;
  vantagemMandoJogador2: number;
  favoritoGeral: string;
  margemVantagem: number;
  leituraEstilistica: string;
  pontosDeAtencao: string[];
}

interface ComparacaoResponse {
  jogador1: PlayerStats;
  jogador2: PlayerStats;
  confrontosDiretos: PartidaHistorico[];
  resumoConfrontoDireto: ResumoConfrontoDireto;
  analiseComparativa: AnaliseComparativa;
}

interface AtributosRadar {
  ataque: number;
  defesa: number;
  eficiencia: number;
  disciplina: number;
  experiencia: number;
}

interface RadarJogadorData {
  jogadorId: string;
  nome: string;
  imagem: string | null;
  atributos: AtributosRadar;
}

interface RadarComparacaoResponse {
  jogador1: RadarJogadorData;
  jogador2: RadarJogadorData | null;
}

/* ----- Simulação de confronto (novo endpoint /jogador/comparar/simulacao) ----- */

interface DesempenhoClube {
  clubeId: string;
  clubeNome: string;
  clubeSigla: string;
  clubeImagem: string | null;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  aproveitamento: number;
  nota: number;
}

interface JogadorSimulacao {
  jogadorId: string;
  nome: string;
  melhoresClubes: DesempenhoClube[];
  clubeMaisUsado: DesempenhoClube | null;
}

interface PlacarProvavel {
  golsJ1: number;
  golsJ2: number;
  probabilidade: number;
}

interface CenarioSimulacao {
  clubeJ1: DesempenhoClube;
  clubeJ2: DesempenhoClube;
  golsEsperadosJ1: number;
  golsEsperadosJ2: number;
  probVitoriaJ1: number;
  probEmpate: number;
  probVitoriaJ2: number;
  favoritoId: string | null;
  margemFavoritismo: number;
  placarMaisProvavel: PlacarProvavel;
  placaresAlternativos: PlacarProvavel[];
  probAmbosMarcam: number;
  probMaisDe25Gols: number;
}

interface SimulacaoResponse {
  jogador1: JogadorSimulacao;
  jogador2: JogadorSimulacao;
  cenarioIdeal: CenarioSimulacao;
  cenarioHabitual: CenarioSimulacao | null;
  confianca: string;
}

/* ----- Raio-X do confronto direto (calculado no front a partir do histórico) ----- */

interface RaioXConfronto {
  totalJogos: number;
  golsJ1: number;
  golsJ2: number;
  mediaGolsPorJogo: number;
  aproveitamentoJ1: number;
  aproveitamentoJ2: number;
  maiorVitoriaJ1: { placar: string; data: string } | null;
  maiorVitoriaJ2: { placar: string; data: string } | null;
  sequencia: { tipo: 'J1' | 'J2' | 'E'; n: number } | null;
  ultimos: ('V' | 'E' | 'D')[]; // mais recente primeiro (esquerda)
}

/* ============================================================
 * Serviços
 * ============================================================ */

const fetchRadarComparacaoService = async (id1: string, id2: string): Promise<RadarComparacaoResponse | null> => {
  try {
    const response = await API.get('/jogador/radar', { params: { id1, id2 } });
    return response.data;
  } catch {
    return null;
  }
};

const fetchSimulacaoService = async (id1: string, id2: string): Promise<SimulacaoResponse | null> => {
  try {
    const response = await API.get('/jogador/comparar/simulacao', { params: { id1, id2 } });
    return response.data;
  } catch {
    return null;
  }
};

const fetchComparacaoService = async (id1: string, id2: string): Promise<ComparacaoResponse> => {
  const response = await API.get('/jogador/comparar', { params: { id1, id2 } });
  return response.data;
};

/* ============================================================
 * Constantes e helpers (fora do componente para não recriar a cada render)
 * ============================================================ */

const COR_J1 = 'var(--primary)';
const COR_J2 = '#ef4444';

const resultBadgeColor: Record<string, string> = {
  V: '#10b981',
  E: '#94a3b8',
  D: '#ef4444',
};

const cardTitleStyle: CSSProperties = {
  borderBottom: '1px solid var(--border-color)',
  paddingBottom: '16px',
  marginBottom: '24px',
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  color: 'var(--text-dark)',
  fontSize: '1.1rem',
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const formatData = (iso: string) => {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso));
};

const parsePercentage = (val: string) => parseFloat(val.replace('%', '').replace(',', '.'));

const getBarWidth = (val1: number, val2: number) => {
  const total = val1 + val2;
  if (total === 0) return 50;
  return (val1 / total) * 100;
};

const getCasaForaResumo = (cf: CasaForaStats) => {
  const vCasa = cf.vClubeCasa + cf.vSelecaoCasa;
  const eCasa = cf.eClubeCasa + cf.eSelecaoCasa;
  const dCasa = cf.dClubeCasa + cf.dSelecaoCasa;
  const totalCasa = vCasa + eCasa + dCasa;
  const vFora = cf.vClubeFora + cf.vSelecaoFora;
  const eFora = cf.eClubeFora + cf.eSelecaoFora;
  const dFora = cf.dClubeFora + cf.dSelecaoFora;
  const totalFora = vFora + eFora + dFora;
  const pct = (v: number, total: number) => total > 0 ? Math.round((v / total) * 100) : 0;

  return {
    casa: { v: vCasa, e: eCasa, d: dCasa, total: totalCasa, aproveitamento: pct(vCasa, totalCasa), golsPro: cf.golsMarcadosCasa, golsContra: cf.golsSofridosCasa, saldo: cf.golsMarcadosCasa - cf.golsSofridosCasa },
    fora: { v: vFora, e: eFora, d: dFora, total: totalFora, aproveitamento: pct(vFora, totalFora), golsPro: cf.golsMarcadosFora, golsContra: cf.golsSofridosFora, saldo: cf.golsMarcadosFora - cf.golsSofridosFora },
  };
};

const getPlacarConfronto = (partida: PartidaHistorico, jogador1Id: string) => {
  if (partida.wo) return 'W.O.';
  if (partida.golsMandante === null || partida.golsVisitante === null) return '-';

  const mandanteEhJogador1 = partida.mandante?.jogadorId === jogador1Id;
  const golsJ1 = mandanteEhJogador1 ? partida.golsMandante : partida.golsVisitante;
  const golsJ2 = mandanteEhJogador1 ? partida.golsVisitante : partida.golsMandante;

  let placar = `${golsJ1} x ${golsJ2}`;

  if (partida.houvePenaltis && partida.penaltisMandante !== null && partida.penaltisVisitante !== null) {
    const penJ1 = mandanteEhJogador1 ? partida.penaltisMandante : partida.penaltisVisitante;
    const penJ2 = mandanteEhJogador1 ? partida.penaltisVisitante : partida.penaltisMandante;
    placar += ` (${penJ1} x ${penJ2} pên.)`;
  }

  return placar;
};

const getVencedorConfronto = (partida: PartidaHistorico, jogador1Id: string, jogador2Id: string) => {
  if (partida.golsMandante === null || partida.golsVisitante === null) return null;

  const mandanteEhJogador1 = partida.mandante?.jogadorId === jogador1Id;
  let golsJ1 = mandanteEhJogador1 ? partida.golsMandante : partida.golsVisitante;
  let golsJ2 = mandanteEhJogador1 ? partida.golsVisitante : partida.golsMandante;

  if (golsJ1 === golsJ2 && partida.houvePenaltis && partida.penaltisMandante !== null && partida.penaltisVisitante !== null) {
    golsJ1 = mandanteEhJogador1 ? partida.penaltisMandante : partida.penaltisVisitante;
    golsJ2 = mandanteEhJogador1 ? partida.penaltisVisitante : partida.penaltisMandante;
  }

  if (golsJ1 > golsJ2) return jogador1Id;
  if (golsJ2 > golsJ1) return jogador2Id;
  return null;
};

const calcularRaioX = (partidas: PartidaHistorico[], jogador1Id: string): RaioXConfronto | null => {
  const validas = partidas
    .filter(p => !p.anulada && p.golsMandante !== null && p.golsVisitante !== null)
    .sort((a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime()); // mais recente primeiro

  if (validas.length === 0) return null;

  let golsJ1 = 0;
  let golsJ2 = 0;
  let v1 = 0;
  let v2 = 0;
  let empates = 0;
  let maiorVitoriaJ1: RaioXConfronto['maiorVitoriaJ1'] = null;
  let maiorVitoriaJ2: RaioXConfronto['maiorVitoriaJ2'] = null;
  let maiorDifJ1 = 0;
  let maiorDifJ2 = 0;
  const resultados: ('V' | 'E' | 'D')[] = []; // perspectiva do jogador 1, mais recente primeiro

  validas.forEach(p => {
    const mandanteEhJ1 = p.mandante?.jogadorId === jogador1Id;
    const g1 = (mandanteEhJ1 ? p.golsMandante : p.golsVisitante) as number;
    const g2 = (mandanteEhJ1 ? p.golsVisitante : p.golsMandante) as number;

    golsJ1 += g1;
    golsJ2 += g2;

    if (g1 > g2) {
      v1++;
      resultados.push('V');
      if (g1 - g2 > maiorDifJ1) {
        maiorDifJ1 = g1 - g2;
        maiorVitoriaJ1 = { placar: `${g1} x ${g2}`, data: formatData(p.dataHora) };
      }
    } else if (g2 > g1) {
      v2++;
      resultados.push('D');
      if (g2 - g1 > maiorDifJ2) {
        maiorDifJ2 = g2 - g1;
        maiorVitoriaJ2 = { placar: `${g2} x ${g1}`, data: formatData(p.dataHora) };
      }
    } else {
      empates++;
      resultados.push('E');
    }
  });

  const total = validas.length;

  let sequencia: RaioXConfronto['sequencia'] = null;
  const ultimo = resultados[0];
  if (ultimo === 'E') {
    sequencia = { tipo: 'E', n: 1 };
  } else {
    let n = 0;
    for (const r of resultados) {
      if (r === ultimo) n++;
      else break;
    }
    sequencia = { tipo: ultimo === 'V' ? 'J1' : 'J2', n };
  }

  return {
    totalJogos: total,
    golsJ1,
    golsJ2,
    mediaGolsPorJogo: (golsJ1 + golsJ2) / total,
    aproveitamentoJ1: ((v1 * 3 + empates) / (total * 3)) * 100,
    aproveitamentoJ2: ((v2 * 3 + empates) / (total * 3)) * 100,
    maiorVitoriaJ1,
    maiorVitoriaJ2,
    sequencia,
    ultimos: resultados.slice(0, 5),
  };
};

/* ============================================================
 * Componentes auxiliares
 * ============================================================ */

function StatRow({ label, val1, val2, type = 'number', highlightBetter = true }: { label: string, val1: string | number, val2: string | number, type?: 'number' | 'currency' | 'percent', highlightBetter?: boolean }) {
  let num1 = typeof val1 === 'string' ? (type === 'percent' ? parsePercentage(val1) : 0) : val1;
  let num2 = typeof val2 === 'string' ? (type === 'percent' ? parsePercentage(val2) : 0) : val2;

  if (type === 'currency') {
    num1 = val1 as number;
    num2 = val2 as number;
  }

  const better1 = highlightBetter && num1 > num2;
  const better2 = highlightBetter && num2 > num1;

  const width1 = getBarWidth(num1, num2);
  const width2 = 100 - width1;

  const display1 = type === 'currency' ? formatCurrency(val1 as number) : val1;
  const display2 = type === 'currency' ? formatCurrency(val2 as number) : val2;

  return (
    <div style={{ marginBottom: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem', fontWeight: '600' }}>
        <span style={{ color: better1 ? 'var(--primary)' : 'var(--text-dark)', fontWeight: better1 ? 'bold' : 'normal', opacity: better1 ? 1 : 0.7 }}>{display1}</span>
        <span style={{ textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '1px', color: 'var(--text-gray)' }}>{label}</span>
        <span style={{ color: better2 ? 'var(--primary)' : 'var(--text-dark)', fontWeight: better2 ? 'bold' : 'normal', opacity: better2 ? 1 : 0.7 }}>{display2}</span>
      </div>
      <div style={{ width: '100%', height: '8px', background: 'var(--bg-body)', borderRadius: '4px', overflow: 'hidden', display: 'flex' }}>
        <div style={{ width: `${width1}%`, background: better1 ? 'var(--primary)' : 'var(--text-gray)', opacity: better1 ? 1 : 0.3, height: '100%', transition: 'width 1s ease' }}></div>
        <div style={{ width: '2px', background: 'var(--bg-card)' }}></div>
        <div style={{ width: `${width2}%`, background: better2 ? 'var(--primary)' : 'var(--text-gray)', opacity: better2 ? 1 : 0.3, height: '100%', transition: 'width 1s ease' }}></div>
      </div>
    </div>
  );
}

function ClubeLogo({ src, sigla, size }: { src: string | null; sigla: string; size: number }) {
  if (src) {
    return <img src={src} alt={sigla} style={{ width: `${size}px`, height: `${size}px`, objectFit: 'contain', flexShrink: 0 }} />;
  }
  return (
    <div style={{
      width: `${size}px`, height: `${size}px`, borderRadius: '50%', flexShrink: 0,
      background: 'var(--bg-card)', border: '1px solid var(--border-color)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: `${Math.max(size * 0.3, 9)}px`, fontWeight: 800, color: 'var(--text-gray)'
    }}>
      {sigla?.slice(0, 3)}
    </div>
  );
}

function MiniStat({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div style={{ background: 'var(--bg-body)', borderRadius: '12px', padding: '14px 16px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: color || 'var(--text-dark)' }}>{value}</div>
      <div style={{ fontSize: '0.68rem', color: 'var(--text-gray)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 700, marginTop: '4px' }}>{label}</div>
      {sub && <div style={{ fontSize: '0.72rem', color: 'var(--text-gray)', marginTop: '4px' }}>{sub}</div>}
    </div>
  );
}

function ChipInfo({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '8px',
      background: 'var(--bg-body)', border: '1px solid var(--border-color)',
      borderRadius: '10px', padding: '8px 14px', fontSize: '0.8rem'
    }}>
      {icon}
      <span style={{ color: 'var(--text-gray)', fontWeight: 600 }}>{label}</span>
      <span style={{ color: 'var(--text-dark)', fontWeight: 800 }}>{value}</span>
    </div>
  );
}

function ClubeColumn({ club, nomeJogador, cor }: { club: DesempenhoClube; nomeJogador: string; cor: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '6px', minWidth: 0 }}>
      <ClubeLogo src={club.clubeImagem} sigla={club.clubeSigla} size={64} />
      <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-dark)', lineHeight: 1.2 }}>{club.clubeNome}</div>
      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: cor }}>{nomeJogador}</div>
      <div style={{ fontSize: '0.72rem', color: 'var(--text-gray)' }}>
        {club.jogos} {club.jogos === 1 ? 'jogo' : 'jogos'} · {club.vitorias}V {club.empates}E {club.derrotas}D
      </div>
      <div style={{ fontSize: '0.72rem', color: 'var(--text-gray)' }}>
        {club.aproveitamento.toFixed(1)}% de aproveitamento
      </div>
    </div>
  );
}

function SimulacaoConfrontoCard({
  sim,
  isLoading,
  jogador1Id,
  nome1,
  nome2,
}: {
  sim: SimulacaoResponse | null | undefined;
  isLoading: boolean;
  jogador1Id: string;
  nome1: string;
  nome2: string;
}) {
  const [aba, setAba] = useState<'ideal' | 'habitual'>('ideal');

  const titulo = (
    <h3 style={cardTitleStyle}>
      <Trophy size={20} color="#EAB308" />
      Simulação de Confronto
    </h3>
  );

  if (isLoading) {
    return (
      <div className="tp-card" style={{ padding: '24px' }}>
        {titulo}
        <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-gray)' }}>Simulando confronto...</div>
      </div>
    );
  }

  if (!sim) {
    return (
      <div className="tp-card" style={{ padding: '24px' }}>
        {titulo}
        <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-gray)' }}>
          Dados insuficientes para simular o confronto (os dois jogadores precisam ter partidas registradas).
        </div>
      </div>
    );
  }

  const temHabitual = !!sim.cenarioHabitual;
  const cenario = aba === 'habitual' && sim.cenarioHabitual ? sim.cenarioHabitual : sim.cenarioIdeal;
  const pl = cenario.placarMaisProvavel;

  const favoritoNome = cenario.favoritoId === null
    ? null
    : cenario.favoritoId === jogador1Id ? nome1 : nome2;
  const favoritoCor = cenario.favoritoId === null
    ? 'var(--text-gray)'
    : cenario.favoritoId === jogador1Id ? COR_J1 : COR_J2;

  const corConfianca = sim.confianca === 'Alta' ? '#10b981' : sim.confianca === 'Média' ? '#f59e0b' : '#ef4444';

  const botaoAba = (ativa: boolean): CSSProperties => ({
    border: '1px solid var(--border-color)',
    background: ativa ? 'var(--primary)' : 'var(--bg-body)',
    color: ativa ? 'white' : 'var(--text-gray)',
    fontWeight: 700,
    fontSize: '0.78rem',
    padding: '8px 14px',
    borderRadius: '10px',
    cursor: 'pointer',
  });

  const renderRankingClubes = (jog: JogadorSimulacao, cor: string, clubeEscolhidoId: string) => (
    <div style={{ background: 'var(--bg-body)', borderRadius: '14px', padding: '16px', border: '1px solid var(--border-color)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontWeight: 800, color: cor, fontSize: '0.9rem' }}>
        <Medal size={16} /> Melhores times de {jog.nome}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {jog.melhoresClubes.map((c, idx) => {
          const escolhido = c.clubeId === clubeEscolhidoId;
          const maisUsado = jog.clubeMaisUsado?.clubeId === c.clubeId;
          return (
            <div
              key={c.clubeId}
              style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                background: 'var(--bg-card)', borderRadius: '10px', padding: '10px 12px',
                border: escolhido ? `1px solid ${cor}` : '1px solid var(--border-color)'
              }}
            >
              <span style={{ fontWeight: 800, color: 'var(--text-gray)', fontSize: '0.8rem', width: '16px' }}>{idx + 1}º</span>
              <ClubeLogo src={c.clubeImagem} sigla={c.clubeSigla} size={28} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-dark)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {c.clubeNome}
                  {maisUsado && (
                    <span style={{ marginLeft: '6px', fontSize: '0.6rem', fontWeight: 800, color: 'var(--primary)', background: 'rgba(78, 62, 255, 0.1)', padding: '2px 6px', borderRadius: '6px', textTransform: 'uppercase' }}>
                      Mais usado
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-gray)' }}>
                  {c.jogos} {c.jogos === 1 ? 'jogo' : 'jogos'} · {c.vitorias}V {c.empates}E {c.derrotas}D · {c.golsPro}:{c.golsContra} gols
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-dark)' }}>{c.aproveitamento.toFixed(0)}%</div>
                <div style={{ fontSize: '0.6rem', color: 'var(--text-gray)', textTransform: 'uppercase', fontWeight: 700 }}>aprov.</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="tp-card" style={{ padding: '24px' }}>
      {titulo}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <p style={{ margin: 0, color: 'var(--text-gray)', fontSize: '0.85rem', maxWidth: '560px', lineHeight: 1.5 }}>
          Se o confronto fosse hoje, em campo neutro, com cada jogador usando o time em que historicamente rende melhor.
        </p>
        {temHabitual && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => setAba('ideal')} style={botaoAba(aba === 'ideal')}>Melhores times</button>
            <button onClick={() => setAba('habitual')} style={botaoAba(aba === 'habitual')}>Times mais usados</button>
          </div>
        )}
      </div>

      {/* Confronto + placar provável */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '12px',
        background: 'var(--bg-body)', borderRadius: '14px', padding: '22px 12px',
        border: '1px solid var(--border-color)'
      }}>
        <ClubeColumn club={cenario.clubeJ1} nomeJogador={nome1} cor={COR_J1} />

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', padding: '0 6px' }}>
          <span style={{ fontSize: '0.62rem', fontWeight: 800, color: 'var(--text-gray)', textTransform: 'uppercase', letterSpacing: '1px' }}>Placar provável</span>
          <span style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--text-dark)', lineHeight: 1, whiteSpace: 'nowrap' }}>
            {pl.golsJ1} x {pl.golsJ2}
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-gray)', fontWeight: 600 }}>{pl.probabilidade.toFixed(1)}% de chance</span>
          <span style={{ fontSize: '0.68rem', color: 'var(--text-gray)', marginTop: '4px' }}>
            Gols esperados: {cenario.golsEsperadosJ1.toFixed(2)} – {cenario.golsEsperadosJ2.toFixed(2)}
          </span>
        </div>

        <ClubeColumn club={cenario.clubeJ2} nomeJogador={nome2} cor={COR_J2} />
      </div>

      {/* Probabilidades */}
      <div style={{ marginTop: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, marginBottom: '8px', gap: '8px' }}>
          <span style={{ color: COR_J1 }}>{nome1} · {cenario.probVitoriaJ1.toFixed(1)}%</span>
          <span style={{ color: 'var(--text-gray)' }}>Empate · {cenario.probEmpate.toFixed(1)}%</span>
          <span style={{ color: COR_J2 }}>{cenario.probVitoriaJ2.toFixed(1)}% · {nome2}</span>
        </div>
        <div style={{ display: 'flex', width: '100%', height: '12px', borderRadius: '6px', overflow: 'hidden', background: 'var(--bg-body)' }}>
          <div style={{ width: `${cenario.probVitoriaJ1}%`, background: COR_J1, transition: 'width 1s ease' }}></div>
          <div style={{ width: `${cenario.probEmpate}%`, background: 'var(--text-gray)', opacity: 0.4, transition: 'width 1s ease' }}></div>
          <div style={{ width: `${cenario.probVitoriaJ2}%`, background: COR_J2, transition: 'width 1s ease' }}></div>
        </div>
      </div>

      {/* Favoritismo + confiança */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '18px', alignItems: 'center' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          background: 'var(--bg-body)', border: `1px solid ${favoritoCor}`,
          borderRadius: '10px', padding: '8px 14px', fontSize: '0.85rem', fontWeight: 800, color: favoritoCor
        }}>
          <Scale size={16} />
          {favoritoNome ? `Favorito: ${favoritoNome} (+${cenario.margemFavoritismo.toFixed(1)} pp)` : 'Confronto equilibrado, sem favorito claro'}
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          fontSize: '0.75rem', fontWeight: 700, color: corConfianca,
          background: 'var(--bg-body)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '8px 12px'
        }}>
          {sim.confianca === 'Baixa' && <AlertTriangle size={14} />}
          Confiança da projeção: {sim.confianca}
        </div>
      </div>

      {/* Chips de mercado */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '14px' }}>
        <ChipInfo icon={<Zap size={14} color="#f59e0b" />} label="Ambos marcam" value={`${cenario.probAmbosMarcam.toFixed(1)}%`} />
        <ChipInfo icon={<Target size={14} color="#ef4444" />} label="+2,5 gols" value={`${cenario.probMaisDe25Gols.toFixed(1)}%`} />
      </div>

      {/* Placares alternativos */}
      {cenario.placaresAlternativos.length > 0 && (
        <div style={{ marginTop: '18px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-gray)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>
            Outros placares possíveis
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {cenario.placaresAlternativos.map((p, idx) => (
              <div
                key={idx}
                style={{
                  background: 'var(--bg-body)', border: '1px solid var(--border-color)',
                  borderRadius: '10px', padding: '8px 14px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-dark)'
                }}
              >
                {p.golsJ1} x {p.golsJ2}
                <span style={{ marginLeft: '8px', color: 'var(--text-gray)', fontWeight: 600, fontSize: '0.75rem' }}>{p.probabilidade.toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ranking de clubes de cada jogador */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '16px', marginTop: '24px' }}>
        {renderRankingClubes(sim.jogador1, COR_J1, cenario.clubeJ1.clubeId)}
        {renderRankingClubes(sim.jogador2, COR_J2, cenario.clubeJ2.clubeId)}
      </div>

      <p style={{ margin: '18px 0 0 0', fontSize: '0.72rem', color: 'var(--text-gray)', lineHeight: 1.5 }}>
        Projeção estatística (distribuição de Poisson) baseada no desempenho de cada jogador com cada clube, na defesa do adversário e no retrospecto direto. Não garante resultado.
      </p>
    </div>
  );
}

/* ============================================================
 * Tela
 * ============================================================ */

export function TelaComparandoJogador() {
  const navigate = useNavigate();
  const { id1, id2 } = useParams();
  const { getAvatarUrl, isMobile } = useAppContext();

  const { data: comparacao, isLoading, isError, error } = useQuery<ComparacaoResponse>({
    queryKey: ['comparacao', id1, id2],
    queryFn: () => fetchComparacaoService(id1!, id2!),
    enabled: !!id1 && !!id2,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { data: radarComp, isLoading: isLoadingRadarComp } = useQuery<RadarComparacaoResponse | null>({
    queryKey: ['comparacaoRadar', id1, id2],
    queryFn: () => fetchRadarComparacaoService(id1!, id2!),
    enabled: !!id1 && !!id2,
    staleTime: 1000 * 60 * 5,
  });

  const { data: simulacao, isLoading: isLoadingSimulacao } = useQuery<SimulacaoResponse | null>({
    queryKey: ['comparacaoSimulacao', id1, id2],
    queryFn: () => fetchSimulacaoService(id1!, id2!),
    enabled: !!id1 && !!id2,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  const comparacaoErrorMessage = useMemo(() => {
    if (!isError) return null;
    const respData = (error as any)?.response?.data;
    if (respData?.message) return respData.message as string;
    return 'Não foi possível carregar a comparação entre esses jogadores no momento.';
  }, [isError, error]);

  const raioX = useMemo(() => {
    if (!comparacao) return null;
    return calcularRaioX(comparacao.confrontosDiretos, comparacao.jogador1.id);
  }, [comparacao]);

  return (
    <DashboardLayout esconderBusca contentStyle={{ paddingBottom: '60px', paddingLeft: isMobile ? '1rem' : '5%', paddingRight: isMobile ? '1rem' : '5%', paddingTop: isMobile ? '20px' : '30px' }}>

      <div>

          <div style={{ maxWidth: '1100px', margin: '0 auto' }}>

            <div style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                <button
                    onClick={() => navigate(-1)}
                    style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '12px',
                        width: '40px',
                        height: '40px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: 'var(--text-dark)',
                        boxShadow: 'var(--shadow-sm)'
                    }}
                >
                    <ChevronLeft size={20} />
                </button>
                <div>
                    <h1 style={{ fontSize: '1.8rem', fontWeight: '700', color: 'var(--text-dark)', margin: 0, lineHeight: 1.2 }}>Comparativo</h1>
                    <p style={{ color: 'var(--text-gray)', fontSize: '0.9rem', marginTop: '4px', margin: 0 }}>Análise detalhada frente a frente</p>
                </div>
            </div>

            {isError ? (
              <div
                className="tp-card"
                style={{
                  padding: '50px 30px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '16px'
                }}
              >
                <div style={{
                  width: '64px', height: '64px', borderRadius: '50%',
                  background: 'rgba(239, 68, 68, 0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <AlertTriangle size={30} color="#ef4444" />
                </div>
                <div>
                  <h3 style={{ margin: 0, color: 'var(--text-dark)', fontSize: '1.1rem', fontWeight: 700 }}>
                    Não foi possível gerar a comparação
                  </h3>
                  <p style={{ margin: '8px 0 0 0', color: 'var(--text-gray)', fontSize: '0.9rem', maxWidth: '420px' }}>
                    {comparacaoErrorMessage}
                  </p>
                </div>
                <button
                  onClick={() => navigate(-1)}
                  style={{
                    marginTop: '8px',
                    background: 'var(--primary)',
                    color: 'white',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: '10px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Voltar
                </button>
              </div>
            ) : isLoading || !comparacao ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '50px' }}>
                  <LoadingSpinner isLoading={true} />
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>

                  <div className="tp-card" style={{ padding: '40px 20px', display: 'flex', justifyContent: 'space-around', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
                      <div style={{ position: 'absolute', inset: 0, opacity: 0.03, background: 'linear-gradient(90deg, var(--primary) 0%, transparent 50%, #ef4444 100%)', pointerEvents: 'none' }}></div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '35%', zIndex: 1 }}>
                          <div
                              style={{
                                  width: '110px',
                                  height: '110px',
                                  borderRadius: '50%',
                                  border: '4px solid var(--primary)',
                                  padding: '4px',
                                  background: 'var(--bg-card)',
                                  marginBottom: '16px',
                                  boxShadow: '0 10px 25px rgba(78, 62, 255, 0.2)'
                              }}
                          >
                            <div style={{
                                width: '100%', height: '100%', borderRadius: '50%',
                                backgroundImage: getAvatarUrl(comparacao.jogador1.imagem) ? `url(${getAvatarUrl(comparacao.jogador1.imagem)})` : 'none',
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                backgroundColor: 'var(--primary)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '2.5rem', color: 'white'
                            }}>
                              {!comparacao.jogador1.imagem && comparacao.jogador1.nome.charAt(0)}
                            </div>
                          </div>
                          <h2 style={{ textAlign: 'center', fontSize: '1.4rem', marginBottom: '4px', color: 'var(--text-dark)', fontWeight: '800' }}>{comparacao.jogador1.nome}</h2>
                          <span style={{ fontSize: '0.9rem', color: 'var(--primary)', fontWeight: '600', background: 'rgba(78, 62, 255, 0.1)', padding: '4px 12px', borderRadius: '20px' }}>
                            {comparacao.jogador1.discord}
                          </span>

                          <div style={{ display: 'flex', gap: '6px', marginTop: '14px' }}>
                              {[...comparacao.jogador1.formaRecente.ultimosResultados].reverse().map((r, idx) => (
                                  <div
                                      key={idx}
                                      title={r === 'V' ? 'Vitória' : r === 'E' ? 'Empate' : 'Derrota'}
                                      style={{
                                          width: '26px', height: '26px', borderRadius: '50%',
                                          background: resultBadgeColor[r] || '#94a3b8',
                                          color: 'white', fontWeight: 800, fontSize: '0.7rem',
                                          display: 'flex', alignItems: 'center', justifyContent: 'center'
                                      }}
                                  >
                                      {r}
                                  </div>
                              ))}
                          </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
                          <div style={{
                              width: '56px',
                              height: '56px',
                              borderRadius: '16px',
                              background: 'var(--bg-body)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              marginBottom: '8px',
                              boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.05)'
                          }}>
                              <Swords size={28} color="var(--text-gray)" />
                          </div>
                          <span style={{ fontWeight: '900', color: 'var(--text-gray)', fontSize: '1.2rem', letterSpacing: '1px' }}>VS</span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '35%', zIndex: 1 }}>
                          <div
                              style={{
                                  width: '110px',
                                  height: '110px',
                                  borderRadius: '50%',
                                  border: '4px solid var(--text-gray)',
                                  padding: '4px',
                                  background: 'var(--bg-card)',
                                  marginBottom: '16px',
                                  boxShadow: 'var(--shadow-md)'
                              }}
                          >
                             <div style={{
                                width: '100%', height: '100%', borderRadius: '50%',
                                backgroundImage: getAvatarUrl(comparacao.jogador2.imagem) ? `url(${getAvatarUrl(comparacao.jogador2.imagem)})` : 'none',
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                backgroundColor: 'var(--text-gray)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '2.5rem', color: 'white'
                            }}>
                              {!comparacao.jogador2.imagem && comparacao.jogador2.nome.charAt(0)}
                            </div>
                          </div>
                          <h2 style={{ textAlign: 'center', fontSize: '1.4rem', marginBottom: '4px', color: 'var(--text-dark)', fontWeight: '800' }}>{comparacao.jogador2.nome}</h2>
                          <span style={{ fontSize: '0.9rem', color: 'var(--text-gray)', fontWeight: '600', background: 'var(--bg-body)', padding: '4px 12px', borderRadius: '20px' }}>
                            {comparacao.jogador2.discord}
                          </span>

                          <div style={{ display: 'flex', gap: '6px', marginTop: '14px' }}>
                              {[...comparacao.jogador2.formaRecente.ultimosResultados].reverse().map((r, idx) => (
                                  <div
                                      key={idx}
                                      title={r === 'V' ? 'Vitória' : r === 'E' ? 'Empate' : 'Derrota'}
                                      style={{
                                          width: '26px', height: '26px', borderRadius: '50%',
                                          background: resultBadgeColor[r] || '#94a3b8',
                                          color: 'white', fontWeight: 800, fontSize: '0.7rem',
                                          display: 'flex', alignItems: 'center', justifyContent: 'center'
                                      }}
                                  >
                                      {r}
                                  </div>
                              ))}
                          </div>
                      </div>
                  </div>

                  {/* ===== Análise Inteligente (vinda do backend) ===== */}
                  <div className="tp-card" style={{ padding: '30px', borderLeft: '4px solid var(--primary)', background: 'linear-gradient(to right, var(--bg-card), var(--hover-bg))' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                          <div style={{ padding: '8px', background: 'rgba(78, 62, 255, 0.1)', borderRadius: '8px' }}>
                             <BrainCircuit size={24} color="var(--primary)" />
                          </div>
                          <h3 style={{ margin: 0, color: 'var(--primary)', fontSize: '1.1rem', fontWeight: '700' }}>Análise Inteligente</h3>
                      </div>

                      <p style={{ lineHeight: '1.7', fontSize: '1rem', color: 'var(--text-dark)', margin: 0 }}>
                          {comparacao.analiseComparativa.favoritoGeral}
                          {comparacao.analiseComparativa.margemVantagem > 0 && (
                            <> &mdash; margem estimada de <strong>{comparacao.analiseComparativa.margemVantagem.toFixed(1)} pp</strong>.</>
                          )}
                      </p>

                      <p style={{ lineHeight: '1.7', fontSize: '0.95rem', color: 'var(--text-gray)', marginTop: '12px', marginBottom: 0 }}>
                          {comparacao.analiseComparativa.leituraEstilistica}
                      </p>

                      {comparacao.analiseComparativa.pontosDeAtencao.length > 0 && (
                          <div style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {comparacao.analiseComparativa.pontosDeAtencao.map((ponto, idx) => (
                                  <div
                                      key={idx}
                                      style={{
                                          display: 'flex', alignItems: 'flex-start', gap: '8px',
                                          background: 'rgba(245, 158, 11, 0.1)',
                                          border: '1px solid rgba(245, 158, 11, 0.2)',
                                          borderRadius: '10px',
                                          padding: '10px 14px',
                                          fontSize: '0.85rem',
                                          color: 'var(--text-dark)',
                                          fontWeight: 600
                                      }}
                                  >
                                      <AlertTriangle size={16} color="#f59e0b" style={{ flexShrink: 0, marginTop: '1px' }} />
                                      {ponto}
                                  </div>
                              ))}
                          </div>
                      )}
                  </div>

                  {/* ===== Simulação de Confronto (melhor time de cada um, placar provável e favoritismo) ===== */}
                  <SimulacaoConfrontoCard
                    sim={simulacao}
                    isLoading={isLoadingSimulacao}
                    jogador1Id={comparacao.jogador1.id}
                    nome1={comparacao.jogador1.nome}
                    nome2={comparacao.jogador2.nome}
                  />

                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${isMobile ? 260 : 400}px), 1fr))`, gap: '24px' }}>

                    <div className="tp-card" style={{ padding: '24px' }}>
                        <h3 style={cardTitleStyle}>
                            <Crown size={20} color="#EAB308" />
                            Conquistas
                        </h3>
                        <StatRow label="Títulos Totais" val1={comparacao.jogador1.titulos} val2={comparacao.jogador2.titulos} />
                        <StatRow label="Finais Disputadas" val1={comparacao.jogador1.finais} val2={comparacao.jogador2.finais} />
                        <StatRow label="Pontuação de Ranking" val1={comparacao.jogador1.pontosCoeficiente} val2={comparacao.jogador2.pontosCoeficiente} />
                    </div>

                    <div className="tp-card" style={{ padding: '24px' }}>
                        <h3 style={cardTitleStyle}>
                            <Activity size={20} color="#10B981" />
                            Performance
                        </h3>
                        <StatRow label="Aproveitamento" val1={comparacao.jogador1.aproveitamento} val2={comparacao.jogador2.aproveitamento} type="percent" />
                        <StatRow label="Vitórias" val1={comparacao.jogador1.vitorias} val2={comparacao.jogador2.vitorias} />
                        <StatRow label="Partidas Jogadas" val1={comparacao.jogador1.jogos} val2={comparacao.jogador2.jogos} />
                    </div>

                    <div className="tp-card" style={{ padding: '24px' }}>
                        <h3 style={cardTitleStyle}>
                            <Target size={20} color="#EF4444" />
                            Ataque & Defesa
                        </h3>
                        <StatRow label="Gols Marcados" val1={comparacao.jogador1.golsMarcados} val2={comparacao.jogador2.golsMarcados} />
                        <StatRow label="Gols Sofridos (Menor melhor)" val1={comparacao.jogador1.golsSofridos} val2={comparacao.jogador2.golsSofridos} highlightBetter={false} />
                        <StatRow label="Saldo de Gols" val1={comparacao.jogador1.golsMarcados - comparacao.jogador1.golsSofridos} val2={comparacao.jogador2.golsMarcados - comparacao.jogador2.golsSofridos} />
                    </div>

                    <div className="tp-card" style={{ padding: '24px' }}>
                        <h3 style={cardTitleStyle}>
                            <TrendingUp size={20} color="#3B82F6" />
                            Valor de Mercado
                        </h3>
                        <StatRow label="Saldo Virtual" val1={comparacao.jogador1.saldoVirtual} val2={comparacao.jogador2.saldoVirtual} type="currency" />
                    </div>

                  </div>

                  {/* ===== Casa x Fora ===== */}
                  <div className="tp-card" style={{ padding: '24px' }}>
                      <h3 style={cardTitleStyle}>
                          <Home size={20} color="#10B981" />
                          Desempenho Casa x Fora
                      </h3>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: '20px' }}>
                          {[comparacao.jogador1, comparacao.jogador2].map((jog, jIdx) => {
                              const resumo = getCasaForaResumo(jog.casaFora);
                              const accent = jIdx === 0 ? 'var(--primary)' : '#ef4444';
                              return (
                                  <div key={jog.id} style={{ background: 'var(--bg-body)', borderRadius: '14px', padding: '18px', border: '1px solid var(--border-color)' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', fontWeight: 800, color: accent }}>
                                          {jog.nome}
                                      </div>

                                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                          {/* Bloco Casa */}
                                          <div style={{ background: 'var(--bg-card)', borderRadius: '10px', padding: '12px', border: '1px solid var(--border-color)' }}>
                                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 800, color: '#10b981', textTransform: 'uppercase', marginBottom: '8px' }}>
                                                  <Home size={14} /> Casa · {resumo.casa.aproveitamento}%
                                              </div>
                                              <div style={{ display: 'flex', gap: '8px', fontSize: '0.85rem', fontWeight: 700 }}>
                                                  <span style={{ color: '#10b981' }}>{resumo.casa.v}V</span>
                                                  <span style={{ color: 'var(--text-gray)' }}>{resumo.casa.e}E</span>
                                                  <span style={{ color: '#ef4444' }}>{resumo.casa.d}D</span>
                                              </div>
                                              {/* Adição dos Gols Casa */}
                                              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--border-color)' }}>
                                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                                      <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-dark)' }}>{resumo.casa.golsPro}</span>
                                                      <span style={{ fontSize: '0.65rem', color: 'var(--text-gray)', textTransform: 'uppercase', fontWeight: 700 }}>GP</span>
                                                  </div>
                                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                                      <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-dark)' }}>{resumo.casa.golsContra}</span>
                                                      <span style={{ fontSize: '0.65rem', color: 'var(--text-gray)', textTransform: 'uppercase', fontWeight: 700 }}>GC</span>
                                                  </div>
                                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                                      <span style={{ fontSize: '0.9rem', fontWeight: 800, color: resumo.casa.saldo >= 0 ? '#10b981' : '#ef4444' }}>
                                                          {resumo.casa.saldo > 0 ? `+${resumo.casa.saldo}` : resumo.casa.saldo}
                                                      </span>
                                                      <span style={{ fontSize: '0.65rem', color: 'var(--text-gray)', textTransform: 'uppercase', fontWeight: 700 }}>SG</span>
                                                  </div>
                                              </div>
                                          </div>

                                          {/* Bloco Fora */}
                                          <div style={{ background: 'var(--bg-card)', borderRadius: '10px', padding: '12px', border: '1px solid var(--border-color)' }}>
                                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 800, color: '#3b82f6', textTransform: 'uppercase', marginBottom: '8px' }}>
                                                  <Plane size={14} /> Fora · {resumo.fora.aproveitamento}%
                                              </div>
                                              <div style={{ display: 'flex', gap: '8px', fontSize: '0.85rem', fontWeight: 700 }}>
                                                  <span style={{ color: '#10b981' }}>{resumo.fora.v}V</span>
                                                  <span style={{ color: 'var(--text-gray)' }}>{resumo.fora.e}E</span>
                                                  <span style={{ color: '#ef4444' }}>{resumo.fora.d}D</span>
                                              </div>
                                              {/* Adição dos Gols Fora */}
                                              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--border-color)' }}>
                                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                                      <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-dark)' }}>{resumo.fora.golsPro}</span>
                                                      <span style={{ fontSize: '0.65rem', color: 'var(--text-gray)', textTransform: 'uppercase', fontWeight: 700 }}>GP</span>
                                                  </div>
                                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                                      <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-dark)' }}>{resumo.fora.golsContra}</span>
                                                      <span style={{ fontSize: '0.65rem', color: 'var(--text-gray)', textTransform: 'uppercase', fontWeight: 700 }}>GC</span>
                                                  </div>
                                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                                      <span style={{ fontSize: '0.9rem', fontWeight: 800, color: resumo.fora.saldo >= 0 ? '#10b981' : '#ef4444' }}>
                                                          {resumo.fora.saldo > 0 ? `+${resumo.fora.saldo}` : resumo.fora.saldo}
                                                      </span>
                                                      <span style={{ fontSize: '0.65rem', color: 'var(--text-gray)', textTransform: 'uppercase', fontWeight: 700 }}>SG</span>
                                                  </div>
                                              </div>
                                          </div>
                                      </div>
                                  </div>
                              );
                          })}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '40px', marginTop: '20px', paddingTop: '18px', borderTop: '1px dashed var(--border-color)' }}>
                          <div style={{ textAlign: 'center' }}>
                              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: comparacao.analiseComparativa.vantagemMandoJogador1 >= 0 ? '#10b981' : '#ef4444' }}>
                                  {comparacao.analiseComparativa.vantagemMandoJogador1 > 0 ? '+' : ''}{comparacao.analiseComparativa.vantagemMandoJogador1.toFixed(1)} pp
                              </div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-gray)', textTransform: 'uppercase', fontWeight: 700, marginTop: '4px' }}>
                                  Vantagem de mando · {comparacao.jogador1.nome}
                              </div>
                          </div>
                          <div style={{ textAlign: 'center' }}>
                              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: comparacao.analiseComparativa.vantagemMandoJogador2 >= 0 ? '#10b981' : '#ef4444' }}>
                                  {comparacao.analiseComparativa.vantagemMandoJogador2 > 0 ? '+' : ''}{comparacao.analiseComparativa.vantagemMandoJogador2.toFixed(1)} pp
                              </div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-gray)', textTransform: 'uppercase', fontWeight: 700, marginTop: '4px' }}>
                                  Vantagem de mando · {comparacao.jogador2.nome}
                              </div>
                          </div>
                      </div>
                  </div>

                  <div className="tp-card" style={{ padding: '24px' }}>
                    <h3 style={cardTitleStyle}>
                        <Sparkles size={20} color="#8b5cf6" />
                        Comparativo de Atributos (Radar)
                    </h3>

                    {isLoadingRadarComp ? (
                        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-gray)' }}>Carregando radar comparativo...</div>
                    ) : !radarComp?.jogador1 || !radarComp?.jogador2 ? (
                        <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-gray)' }}>Dados insuficientes para gerar o gráfico comparativo.</div>
                    ) : (() => {
                        const a1 = radarComp.jogador1.atributos;
                        const a2 = radarComp.jogador2.atributos;

                        const chartData = [
                            { subject: 'Ataque', J1: a1.ataque, J2: a2.ataque, fullMark: 100 },
                            { subject: 'Defesa', J1: a1.defesa, J2: a2.defesa, fullMark: 100 },
                            { subject: 'Eficiência', J1: a1.eficiencia, J2: a2.eficiencia, fullMark: 100 },
                            { subject: 'Disciplina', J1: a1.disciplina, J2: a2.disciplina, fullMark: 100 },
                            { subject: 'Experiência', J1: a1.experiencia, J2: a2.experiencia, fullMark: 100 },
                        ];

                        return (
                              <div>
                                  <div style={{ width: '100%', height: '300px' }}>
                                      <ResponsiveContainer width="100%" height="100%">
                                          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                                              <PolarGrid stroke="var(--border-color)" />
                                              <PolarAngleAxis dataKey="subject" stroke="var(--text-gray)" tick={{ fill: 'var(--text-gray)', fontSize: 12 }} />
                                              <Radar name={radarComp.jogador1.nome} dataKey="J1" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.3} />
                                              <Radar name={radarComp.jogador2.nome} dataKey="J2" stroke="#ef4444" fill="#ef4444" fillOpacity={0.3} />
                                              <Legend />
                                          </RadarChart>
                                      </ResponsiveContainer>
                                  </div>

                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '20px' }}>
                                      {[
                                          { label: 'Ataque', v1: a1.ataque, v2: a2.ataque },
                                          { label: 'Defesa', v1: a1.defesa, v2: a2.defesa },
                                          { label: 'Eficiência', v1: a1.eficiencia, v2: a2.eficiencia },
                                          { label: 'Disciplina', v1: a1.disciplina, v2: a2.disciplina },
                                          { label: 'Experiência', v1: a1.experiencia, v2: a2.experiencia },
                                      ].map((item, idx) => {
                                          const better1 = item.v1 > item.v2;
                                          const better2 = item.v2 > item.v1;
                                          return (
                                              <div
                                                  key={idx}
                                                  style={{
                                                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                                      background: 'var(--bg-body)', padding: '10px 18px', borderRadius: '10px',
                                                      border: '1px solid var(--border-color)'
                                                  }}
                                              >
                                                  <span style={{ fontWeight: better1 ? 800 : 600, color: better1 ? 'var(--primary)' : 'var(--text-dark)', fontSize: '0.95rem', width: '60px' }}>
                                                      {item.v1}
                                                  </span>
                                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-gray)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '1px' }}>
                                                      {item.label}
                                                  </span>
                                                  <span style={{ fontWeight: better2 ? 800 : 600, color: better2 ? '#ef4444' : 'var(--text-dark)', fontSize: '0.95rem', width: '60px', textAlign: 'right' }}>
                                                      {item.v2}
                                                  </span>
                                              </div>
                                          );
                                      })}
                                  </div>
                              </div>
                          );
                    })()}
                </div>

                  {/* ===== Estilo de Jogo & Forma Recente ===== */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: '24px' }}>
                      <div className="tp-card" style={{ padding: '24px' }}>
                          <h3 style={{ ...cardTitleStyle, marginBottom: '20px' }}>
                              <Sparkles size={20} color="#8b5cf6" />
                              Estilo Provável
                          </h3>

                          {[comparacao.jogador1, comparacao.jogador2].map((jog, jIdx) => (
                              <div key={jog.id} style={{ marginBottom: jIdx === 0 ? '18px' : 0, background: 'var(--bg-body)', borderRadius: '12px', padding: '14px 16px', border: '1px solid var(--border-color)' }}>
                                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: jIdx === 0 ? 'var(--primary)' : '#ef4444', marginBottom: '6px' }}>
                                      {jog.nome}
                                  </div>
                                  <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-dark)', marginBottom: '8px', lineHeight: 1.4 }}>
                                      {jog.estilo.estiloProvavel}
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                      {jog.estilo.caracteristicas.map((c, idx) => (
                                          <div key={idx} style={{ fontSize: '0.78rem', color: 'var(--text-gray)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                              <Sparkles size={12} style={{ color: '#8b5cf6', flexShrink: 0 }} /> {c}
                                          </div>
                                      ))}
                                  </div>
                              </div>
                          ))}
                      </div>

                      <div className="tp-card" style={{ padding: '24px' }}>
                          <h3 style={{ ...cardTitleStyle, marginBottom: '20px' }}>
                              <Flame size={20} color="#f97316" />
                              Forma Recente
                          </h3>

                          {[comparacao.jogador1, comparacao.jogador2].map((jog, jIdx) => (
                              <div
                                  key={jog.id}
                                  style={{
                                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                      background: 'var(--bg-body)', borderRadius: '12px', padding: '14px 16px',
                                      border: '1px solid var(--border-color)',
                                      marginBottom: jIdx === 0 ? '12px' : 0
                                  }}
                              >
                                  <div>
                                      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: jIdx === 0 ? 'var(--primary)' : '#ef4444', marginBottom: '4px' }}>
                                          {jog.nome}
                                      </div>
                                      <div style={{ display: 'flex', gap: '4px' }}>
                                          {[...jog.formaRecente.ultimosResultados].reverse().map((r, idx) => (
                                              <div
                                                  key={idx}
                                                  style={{
                                                      width: '22px', height: '22px', borderRadius: '50%',
                                                      background: resultBadgeColor[r] || '#94a3b8',
                                                      color: 'white', fontWeight: 800, fontSize: '0.65rem',
                                                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                                                  }}
                                              >
                                                  {r}
                                              </div>
                                          ))}
                                      </div>
                                  </div>
                                  <div style={{ textAlign: 'right' }}>
                                      <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-dark)' }}>{jog.formaRecente.pontuacaoForma}</div>
                                      <div style={{ fontSize: '0.7rem', color: 'var(--text-gray)', fontWeight: 700 }}>{jog.formaRecente.tendencia}</div>
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>

                <ComparacaoExtras
                    id1={comparacao.jogador1.id}
                    id2={comparacao.jogador2.id}
                    nome1={comparacao.jogador1.nome}
                    nome2={comparacao.jogador2.nome}
                  />

                  <div className="tp-card" style={{ padding: '24px' }}>
                      <h3 style={cardTitleStyle}>
                          <History size={20} color="var(--primary)" />
                          Confronto Direto
                      </h3>

                      {comparacao.confrontosDiretos.length === 0 ? (
                          <p style={{ color: 'var(--text-gray)', fontSize: '0.95rem', textAlign: 'center', padding: '20px 0' }}>
                              Estes jogadores ainda não se enfrentaram.
                          </p>
                      ) : (
                        <>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '32px', marginBottom: '28px', padding: '20px', background: 'var(--bg-body)', borderRadius: '12px' }}>
                              <div style={{ textAlign: 'center' }}>
                                  <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--primary)' }}>{comparacao.resumoConfrontoDireto.vitoriasJogador1}</div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-gray)', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '4px' }}>{comparacao.jogador1.nome}</div>
                              </div>
                              <div style={{ textAlign: 'center' }}>
                                  <div style={{ fontSize: '1.8rem', fontWeight: '800', color: 'var(--text-gray)' }}>{comparacao.resumoConfrontoDireto.empates}</div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-gray)', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '4px' }}>Empates</div>
                              </div>
                              <div style={{ textAlign: 'center' }}>
                                  <div style={{ fontSize: '1.8rem', fontWeight: '800', color: '#ef4444' }}>{comparacao.resumoConfrontoDireto.vitoriasJogador2}</div>
                                  <div style={{ fontSize: '0.75rem', color: 'var(--text-gray)', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '4px' }}>{comparacao.jogador2.nome}</div>
                              </div>
                          </div>

                          {/* ===== Raio-X do confronto direto ===== */}
                          {raioX && (
                            <div style={{ marginBottom: '28px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-gray)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                                    <Shield size={16} color="var(--primary)" /> Raio-X do confronto
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '12px' }}>
                                    <MiniStat label="Jogos válidos" value={String(raioX.totalJogos)} />
                                    <MiniStat
                                        label="Gols no confronto"
                                        value={`${raioX.golsJ1} x ${raioX.golsJ2}`}
                                        sub={`${comparacao.jogador1.nome} x ${comparacao.jogador2.nome}`}
                                    />
                                    <MiniStat label="Média de gols/jogo" value={raioX.mediaGolsPorJogo.toFixed(2)} />
                                    <MiniStat
                                        label={`Aproveitamento · ${comparacao.jogador1.nome}`}
                                        value={`${raioX.aproveitamentoJ1.toFixed(0)}%`}
                                        color={COR_J1}
                                    />
                                    <MiniStat
                                        label={`Aproveitamento · ${comparacao.jogador2.nome}`}
                                        value={`${raioX.aproveitamentoJ2.toFixed(0)}%`}
                                        color={COR_J2}
                                    />
                                    <MiniStat
                                        label={`Maior vitória · ${comparacao.jogador1.nome}`}
                                        value={raioX.maiorVitoriaJ1 ? raioX.maiorVitoriaJ1.placar : '-'}
                                        sub={raioX.maiorVitoriaJ1?.data}
                                        color={COR_J1}
                                    />
                                    <MiniStat
                                        label={`Maior vitória · ${comparacao.jogador2.nome}`}
                                        value={raioX.maiorVitoriaJ2 ? raioX.maiorVitoriaJ2.placar : '-'}
                                        sub={raioX.maiorVitoriaJ2?.data}
                                        color={COR_J2}
                                    />
                                    <MiniStat
                                        label="Sequência atual"
                                        value={
                                            raioX.sequencia
                                              ? raioX.sequencia.tipo === 'E'
                                                ? 'Empate'
                                                : `${raioX.sequencia.n} ${raioX.sequencia.n === 1 ? 'vitória' : 'vitórias'}`
                                              : '-'
                                        }
                                        sub={
                                            raioX.sequencia
                                              ? raioX.sequencia.tipo === 'E'
                                                ? 'no último jogo'
                                                : `de ${raioX.sequencia.tipo === 'J1' ? comparacao.jogador1.nome : comparacao.jogador2.nome}`
                                              : undefined
                                        }
                                        color={
                                            raioX.sequencia?.tipo === 'J1' ? COR_J1 : raioX.sequencia?.tipo === 'J2' ? COR_J2 : undefined
                                        }
                                    />
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '16px', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '0.72rem', color: 'var(--text-gray)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                        Últimos confrontos · {comparacao.jogador1.nome}
                                    </span>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                        {raioX.ultimos.map((r, idx) => (
                                            <div
                                                key={idx}
                                                title={r === 'V' ? 'Vitória' : r === 'E' ? 'Empate' : 'Derrota'}
                                                style={{
                                                    width: '22px', height: '22px', borderRadius: '50%',
                                                    background: resultBadgeColor[r],
                                                    color: 'white', fontWeight: 800, fontSize: '0.65rem',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                                                }}
                                            >
                                                {r}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                          )}

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              {comparacao.confrontosDiretos.map((partida) => {
                                  const vencedorId = getVencedorConfronto(partida, comparacao.jogador1.id, comparacao.jogador2.id);
                                  const clubeJ1 = partida.mandante?.jogadorId === comparacao.jogador1.id ? partida.mandante : partida.visitante;
                                  const clubeJ2 = partida.mandante?.jogadorId === comparacao.jogador1.id ? partida.visitante : partida.mandante;

                                  return (
                                      <div
                                          key={partida.id}
                                          style={{
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'space-between',
                                              padding: '14px 16px',
                                              background: 'var(--bg-body)',
                                              borderRadius: '10px',
                                              border: partida.anulada ? '1px dashed var(--border-color)' : '1px solid transparent',
                                              opacity: partida.anulada ? 0.6 : 1
                                          }}
                                      >
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '32%' }}>
                                              {clubeJ1?.clubeImagem && (
                                                  <img
                                                      src={clubeJ1.clubeImagem}
                                                      alt={clubeJ1.clubeSigla}
                                                      style={{ width: '24px', height: '24px', objectFit: 'contain', flexShrink: 0 }}
                                                  />
                                              )}
                                              <span style={{
                                                  fontWeight: vencedorId === comparacao.jogador1.id ? '800' : '500',
                                                  color: vencedorId === comparacao.jogador1.id ? 'var(--primary)' : 'var(--text-dark)',
                                                  fontSize: '0.9rem'
                                              }}>
                                                  {clubeJ1?.clubeSigla || '-'}
                                              </span>
                                          </div>

                                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '36%' }}>
                                              <span style={{ fontWeight: '700', fontSize: '0.95rem', color: 'var(--text-dark)' }}>
                                                  {getPlacarConfronto(partida, comparacao.jogador1.id)}
                                              </span>
                                              <span style={{ fontSize: '0.7rem', color: 'var(--text-gray)', marginTop: '2px' }}>
                                                  {formatData(partida.dataHora)}
                                              </span>
                                              {partida.anulada && (
                                                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: '#ef4444', marginTop: '2px' }}>
                                                      <Ban size={12} /> Anulada
                                                  </span>
                                              )}
                                          </div>

                                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', width: '32%' }}>
                                              <span style={{
                                                  fontWeight: vencedorId === comparacao.jogador2.id ? '800' : '500',
                                                  color: vencedorId === comparacao.jogador2.id ? '#ef4444' : 'var(--text-dark)',
                                                  fontSize: '0.9rem'
                                              }}>
                                                  {clubeJ2?.clubeSigla || '-'}
                                              </span>
                                              {clubeJ2?.clubeImagem && (
                                                  <img
                                                      src={clubeJ2.clubeImagem}
                                                      alt={clubeJ2.clubeSigla}
                                                      style={{ width: '24px', height: '24px', objectFit: 'contain', flexShrink: 0 }}
                                                  />
                                              )}
                                          </div>
                                      </div>
                                  );
                              })}
                          </div>
                        </>
                      )}
                  </div>

              </div>
            )}
          </div>
        </div>
    </DashboardLayout>
  );
}