import { useState, useMemo, Fragment } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { pdf } from '@react-pdf/renderer';
import { saveAs } from 'file-saver';
import { 
  LayoutDashboard,
  Trophy, 
  Shield,  
  Crown,
  TrendingUp,
  Plus,
  ArrowLeft,
  Dices,
  GitBranch,
  Palette,
  FileText,
  CalendarDays,
  ChevronRight,
  AlertCircle,
  Gavel,
  Sparkles,
  RefreshCw,
  ShieldAlert,
  Target,
  Users,
  UserPlus,
  ClipboardCheck
} from 'lucide-react';
import { API, API_ANALISE } from '../services/api';
import '../styles/TorneiosPage.css';
import PopupAdicionarJFase from '../components/PopupAdicionarJFase';
import PopupColorirPos from '../components/PopupColorirPos';
import PopupSorteio from '../components/PopupSorteio';
import PopupCopaReal from '../components/PopupCopaReal';
import PopupCopaLiga from '../components/PopupCopaLiga';
import PopupPunicao from '../components/PopupPunicao';
import PopupCriarEquipe from '../components/PopupCriarEquipe';
import PopupAdicionarMembroEquipe from '../components/PopupAdicionarMembroEquipe';
import PopupDefinirCapitao from '../components/PopupDefinirCapitao';
import PopupFinalizarLiga from '../components/PopupFinalizarLiga';
import PopupConfigurarGrupos from '../components/PopupConfigurarGrupos';
import SecaoGrupos from '../components/SecaoGrupos';
import { PdfRelatorioFase } from '../components/RelatorioFase';
import { useAppContext } from '../context/AppContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { extrairErro } from '../utils/extrairErro';
import type {
  CandidatoEquipe,
  EquipeResumoDTO,
  EquipeTabelaoDTO,
  MembroEquipeDTO,
} from '../types/equipe';

interface FaseTorneioDTO {
  id: string;
  nome: string;
  ordem: number;
  torneioId: string;
  torneioNome: string;
  tipoTorneio: 'PONTOS_CORRIDOS' | 'GRUPOS' | 'MATA_MATA' | 'JOGO_UNICO';
  numeroRodadas: number | null;
  faseInicialMataMata: string | null;
  temJogoVolta: boolean | null;
  algoritmoLiga: string | null;
  algoritmoMataMata: string | null;
}

interface ParticipanteFase {
  id?: string; 
  posicao: number;
  jogadorClubeId: string;
  nomeJogador: string;
  nomeClube: string;
  imagemClube: string;
  pontos: number;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  golsPro: number;
  golsContra: number;
  saldoGols: number;
  zonaNome: string;
  zonaCor: string;
}

interface TimeAnaliseDTO {
  jogadorClubeId: string;
  nomeJogador: string | null;
  nomeClube: string | null;
  posicaoMedia: number;
  posicaoMediana: number;
  probTitulo: number;
  probZona: number | null;
  probRebaixamento: number | null;
  zonaNome: string | null;
  zonaCor: string | null;
  distribuicaoPosicoes: Record<string, number>;
}

interface AnaliseFaseDTO {
  faseId: string;
  calculadoEm: string;
  numeroSimulacoes: number;
  faseEncerrada: boolean;
  favorito: {
    jogadorClubeId: string;
    nomeJogador: string | null;
    nomeClube: string | null;
    probTitulo: number;
  };
  times: TimeAnaliseDTO[];
}

type StatusSituacao =
  | 'CAMPEAO_MATEMATICO'
  | 'ELIMINADO_DO_TITULO'
  | 'REBAIXAMENTO_MATEMATICO'
  | 'ZONA_GARANTIDA'
  | 'EM_DISPUTA';

interface SituacaoTimeDTO {
  jogadorClubeId: string;
  nomeJogador: string;
  nomeClube: string;
  status: StatusSituacao;
  mensagem: string;
  pontosMinimoGarantido: number;
  pontosMaximoPossivel: number;
  jogosRestantes: number;
}

interface TimeDecisivoDTO {
  jogadorClubeId: string;
  nomeJogador: string;
  nomeClube: string;
  metrica: 'probTitulo' | 'probRebaixamento' | 'probZona';
  probSeVitoria: number;
  probSeEmpate: number;
  probSeDerrota: number;
  impacto: number;
}

interface JogoDecisivoDTO {
  partidaId: string | null;
  numeroRodada: number | null;
  mandante: string | null;
  visitante: string | null;
  impacto: 'ALTO' | 'MEDIO';
  variacaoMaxima: number;
  times: TimeDecisivoDTO[];
}

interface ParecerFaseDTO {
  faseId: string;
  calculadoEm: string;
  proximaRodada: number | null;
  situacoes: SituacaoTimeDTO[];
  jogosDecisivos: JogoDecisivoDTO[];
}

const LABEL_STATUS: Record<StatusSituacao, string> = {
  CAMPEAO_MATEMATICO: 'Matematicamente campeão',
  ELIMINADO_DO_TITULO: 'Impossível do título',
  REBAIXAMENTO_MATEMATICO: 'Matematicamente rebaixado',
  ZONA_GARANTIDA: 'Garantido na 1ª divisão',
  EM_DISPUTA: 'Em disputa',
};

const COR_STATUS: Record<StatusSituacao, string> = {
  CAMPEAO_MATEMATICO: '#f59e0b',
  ELIMINADO_DO_TITULO: '#6b7280',
  REBAIXAMENTO_MATEMATICO: '#ef4444',
  ZONA_GARANTIDA: '#10b981',
  EM_DISPUTA: '#6366f1',
};

const LABEL_METRICA: Record<TimeDecisivoDTO['metrica'], string> = {
  probTitulo: 'título',
  probRebaixamento: 'rebaixamento',
  probZona: 'zona atual',
};

function formatarPercentual(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—';
  return `${(valor * 100).toFixed(1)}%`;
}

function formatarDataHora(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function formatarSaldo(valor: number): string {
  return valor > 0 ? `+${valor}` : String(valor);
}

function corSaldo(valor: number): string {
  if (valor > 0) return '#10b981';
  if (valor < 0) return '#ef4444';
  return 'var(--text-gray)';
}

function EquipeAvatar({ nome, imagem, tamanho = 40 }: { nome: string; imagem?: string | null; tamanho?: number }) {
  const estilo = { width: tamanho, height: tamanho, borderRadius: tamanho * 0.3 };
  if (imagem) {
    return (
      <img
        src={imagem}
        alt={nome}
        className="clas-avatar"
        style={estilo}
        onError={(e) => {
          (e.target as HTMLImageElement).src = 'https://via.placeholder.com/40?text=?';
        }}
      />
    );
  }
  return (
    <div className="clas-avatar clas-avatar-fallback" style={estilo}>
      {nome.trim().charAt(0).toUpperCase() || '?'}
    </div>
  );
}

export function TelaFase() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { faseId, torneioId, temporadaId } = useParams();
  const { currentUser, isAdmin, isMobile } = useAppContext();

  const [searchTerm, setSearchTerm] = useState('');
  const [gerandoPdf, setGerandoPdf] = useState(false);

  const [showAddPlayerPopup, setShowAddPlayerPopup] = useState(false);
  const [showColorirPopup, setShowColorirPopup] = useState(false);
  const [showSorteioPopup, setShowSorteioPopup] = useState(false);
  const [showCopaRealPopup, setShowCopaRealPopup] = useState(false);
  const [showCopaLigaPopup, setShowCopaLigaPopup] = useState(false);
  const [showCriarEquipePopup, setShowCriarEquipePopup] = useState(false);
  const [showMembroEquipePopup, setShowMembroEquipePopup] = useState(false);
  const [showCapitaoPopup, setShowCapitaoPopup] = useState(false);
  const [showFinalizarLigaPopup, setShowFinalizarLigaPopup] = useState(false);

  const [equipeExpandida, setEquipeExpandida] = useState<string | null>(null);
  const [validacaoElenco, setValidacaoElenco] = useState<string[] | null>(null);

  const [gruposVersao, setGruposVersao] = useState(0);
  
  const [punicaoTarget, setPunicaoTarget] = useState<{
    id: string;
    nome: string;
    clube: string;
  } | null>(null);

  const { data: fase, isLoading: isLoadingFase } = useQuery<FaseTorneioDTO>({
    queryKey: ['fase-detalhe', faseId],
    queryFn: async () => {
      const response = await API.get(`/fase-torneio/${faseId}`);
      return response.data;
    },
    enabled: !!faseId,
    staleTime: 1000 * 30,
  });

  const ehLigaClas = fase?.tipoTorneio === 'PONTOS_CORRIDOS' && fase?.algoritmoLiga === 'TORNEIO_CLAS';
  const ehMataMataClas = fase?.tipoTorneio === 'MATA_MATA' && fase?.algoritmoMataMata === 'TORNEIO_CLAS';
  const ehClas = ehLigaClas || ehMataMataClas;
  const ehGrupos =
    fase?.tipoTorneio === 'GRUPOS' ||
    (fase?.tipoTorneio === 'PONTOS_CORRIDOS' && fase?.algoritmoLiga === 'FASE_GRUPOS');

  const { data: participantes = [], isLoading: isLoadingParticipantes } = useQuery<ParticipanteFase[]>({
    queryKey: ['participantes-fase', faseId],
    queryFn: async () => {
      const response = await API.get(`/participacao-fase/fase/${faseId}`);
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: !!faseId,
    refetchInterval: 5000,
    staleTime: 2000
  });

  const { data: equipes = [] } = useQuery<EquipeResumoDTO[]>({
    queryKey: ['equipes-torneio', torneioId],
    queryFn: async () => {
      const response = await API.get(`/equipe/torneio/${torneioId}`);
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: !!torneioId && ehLigaClas,
    staleTime: 1000 * 60,
  });

  const { data: tabelaoEquipes = [], isLoading: isLoadingTabelao } = useQuery<EquipeTabelaoDTO[]>({
    queryKey: ['tabelao-equipes', faseId],
    queryFn: async () => {
      const response = await API.get(`/equipe/fase/${faseId}/tabelao`);
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: !!faseId && ehLigaClas,
    refetchInterval: 10000,
    staleTime: 5000,
  });

  const {
    data: analise,
    isLoading: isLoadingAnalise,
    isError: isErrorAnalise,
    error: erroAnalise,
  } = useQuery<AnaliseFaseDTO>({
    queryKey: ['analise-fase', faseId],
    queryFn: async () => {
      const response = await API_ANALISE.get(`/fases/${faseId}/analise`);
      return response.data;
    },
    enabled: !!faseId,
    retry: false,
    staleTime: 1000 * 60,
    refetchOnWindowFocus: false,
  });

  const statusHttpErroAnalise = (erroAnalise as AxiosError)?.response?.status;
  const analiseAindaNaoCalculada = isErrorAnalise && statusHttpErroAnalise === 404;
  const servicoAnaliseIndisponivel = isErrorAnalise && statusHttpErroAnalise !== 404;

  const {
    data: parecer,
    isError: isErrorParecer,
  } = useQuery<ParecerFaseDTO>({
    queryKey: ['parecer-fase', faseId],
    queryFn: async () => {
      const response = await API_ANALISE.get(`/fases/${faseId}/parecer`);
      return response.data;
    },
    enabled: !!faseId,
    retry: false,
    staleTime: 1000 * 60,
    refetchOnWindowFocus: false,
  });

  const parecerIndisponivel = isErrorParecer;

  const gerarAnaliseMutation = useMutation({
    mutationFn: async () => {
      return API_ANALISE.post(`/fases/${faseId}/sync`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['analise-fase', faseId] });
    },
  });

  const validarElencoMutation = useMutation({
    mutationFn: async () => {
      const response = await API.get<string[]>(`/equipe/fase/${faseId}/validar`);
      return Array.isArray(response.data) ? response.data : [];
    },
    onSuccess: (erros) => setValidacaoElenco(erros),
    onError: (err) => setValidacaoElenco([extrairErro(err, 'Não foi possível validar o elenco.')]),
  });

  const equipePorId = useMemo(() => {
    return new Map(equipes.map((e) => [e.id, e]));
  }, [equipes]);

  const equipePorParticipacao = useMemo(() => {
    const mapa = new Map<string, { id: string; nome: string }>();
    tabelaoEquipes.forEach((t) => {
      t.membros.forEach((m) => {
        mapa.set(m.participacaoId, { id: t.classificacao.equipeId, nome: t.classificacao.nome });
      });
    });
    return mapa;
  }, [tabelaoEquipes]);

  const membrosPorEquipe = useMemo(() => {
    const mapa: Record<string, MembroEquipeDTO[]> = {};
    tabelaoEquipes.forEach((t) => {
      mapa[t.classificacao.equipeId] = t.membros;
    });
    return mapa;
  }, [tabelaoEquipes]);

  const candidatosSemEquipe = useMemo<CandidatoEquipe[]>(() => {
    return participantes
      .filter((p) => !!p.id && !equipePorParticipacao.has(p.id))
      .map((p) => ({
        participacaoId: p.id as string,
        jogadorClubeId: p.jogadorClubeId,
        nomeJogador: p.nomeJogador,
        nomeClube: p.nomeClube,
      }));
  }, [participantes, equipePorParticipacao]);

  const liderLiga = useMemo(() => {
    if (tabelaoEquipes.length === 0) return null;
    const t = tabelaoEquipes[0];
    return {
      nome: t.classificacao.nome,
      imagem: equipePorId.get(t.classificacao.equipeId)?.imagem ?? null,
      pontos: t.classificacao.pontos,
      membros: t.membros.length,
    };
  }, [tabelaoEquipes, equipePorId]);

  const filteredParticipantes = useMemo(() => {
    const termo = searchTerm.toLowerCase();
    return participantes.filter(p =>
      (p?.nomeJogador || '').toLowerCase().includes(termo) ||
      (p?.nomeClube || '').toLowerCase().includes(termo) ||
      (p?.id ? (equipePorParticipacao.get(p.id)?.nome || '').toLowerCase().includes(termo) : false)
    );
  }, [participantes, searchTerm, equipePorParticipacao]);

  const legendas = useMemo(() => {
    const zones = new Map<string, string>();
    participantes.forEach(p => {
      if (p.zonaNome && p.zonaCor && p.zonaCor !== '#FFFFFF') {
        zones.set(p.zonaNome, p.zonaCor);
      }
    });
    return Array.from(zones.entries());
  }, [participantes]);

  const timesOrdenadosPorPosicao = useMemo(() => {
    if (!analise?.times) return [];
    return [...analise.times].sort((a, b) => a.posicaoMedia - b.posicaoMedia);
  }, [analise]);

  const situacoesRelevantes = useMemo(() => {
    if (!parecer?.situacoes) return [];
    const ordem: StatusSituacao[] = [
      'CAMPEAO_MATEMATICO',
      'REBAIXAMENTO_MATEMATICO',
      'ZONA_GARANTIDA',
      'ELIMINADO_DO_TITULO',
      'EM_DISPUTA',
    ];
    return [...parecer.situacoes].sort(
      (a, b) => ordem.indexOf(a.status) - ordem.indexOf(b.status)
    );
  }, [parecer]);

  const isProprietario = currentUser && currentUser.cargo === 'PROPRIETARIO';
  const isDiretor = currentUser && currentUser.cargo === 'DIRETOR';
  const podeGerirEquipes = Boolean(isProprietario || isDiretor);

  const colunasTabela = (isAdmin ? 11 : 10) + (ehLigaClas ? 1 : 0);

  const aposAlterarEquipes = () => {
    setValidacaoElenco(null);
    queryClient.invalidateQueries({ queryKey: ['tabelao-equipes', faseId] });
    queryClient.invalidateQueries({ queryKey: ['equipes-torneio', torneioId] });
    queryClient.invalidateQueries({ queryKey: ['participantes-fase', faseId] });
  };

  const aposFinalizarLiga = () => {
    queryClient.invalidateQueries({ queryKey: ['tabelao-equipes', faseId] });
    queryClient.invalidateQueries({ queryKey: ['participantes-fase', faseId] });
    queryClient.invalidateQueries({ queryKey: ['fase-detalhe', faseId] });
    queryClient.invalidateQueries({ queryKey: ['analise-fase', faseId] });
    queryClient.invalidateQueries({ queryKey: ['parecer-fase', faseId] });
  };

  const handleExportarPdf = async () => {
    if (gerandoPdf) return;
    setGerandoPdf(true);
    try {
      const response = await API.get(`/fase-torneio/${faseId}/dados-exportacao`);
      const exportData = response.data;

      if (!exportData?.classificacao) throw new Error("Dados incompletos");

      const doc = <PdfRelatorioFase data={exportData} />;
      const blob = await pdf(doc).toBlob();
      if (!blob) throw new Error("Erro blob");

      const safeFileName = exportData.faseNome ? exportData.faseNome.replace(/\s+/g, '_') : 'Relatorio';
      saveAs(blob, `Torneio_DDO_${safeFileName}.pdf`);
    } catch (error) {
      console.error(error);
      alert("Erro ao baixar o PDF.");
    } finally {
      setGerandoPdf(false);
    }
  };

  const renderSkeletons = () => Array(8).fill(0).map((_, i) => (
    <tr key={i}>
      <td><div className="skeleton" style={{ width: '20px', height: '20px' }}></div></td>
      <td>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="skeleton" style={{ width: '28px', height: '28px', borderRadius: '50%' }}></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div className="skeleton" style={{ width: '120px', height: '14px' }}></div>
          </div>
        </div>
      </td>
      {Array(8).fill(0).map((__, j) => (
        <td key={j}><div className="skeleton" style={{ width: '20px', height: '14px' }}></div></td>
      ))}
    </tr>
  ));

  return (
    <DashboardLayout
      searchPlaceholder="Buscar participante..."
      searchValue={searchTerm}
      onSearchChange={setSearchTerm}
      contentStyle={{ padding: isMobile ? '1rem' : '2rem 3rem' }}
    >
       <style>{`
        .glass-panel {
          background: var(--bg-card);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid var(--border-color);
          border-radius: 24px;
          overflow: hidden;
          box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.05);
        }

        .hero-section {
          position: relative;
          border-radius: 24px;
          background: linear-gradient(120deg, #1a1a2e 0%, #16213e 100%);
          overflow: hidden;
          padding: 40px;
          color: white;
          margin-bottom: 30px;
          box-shadow: 0 20px 40px -10px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: space-between;
          min-height: 280px;
        }
        
        .hero-bg-anim {
          position: absolute;
          top: -50%;
          left: -20%;
          width: 200%;
          height: 200%;
          background: radial-gradient(circle, rgba(78,62,255,0.4) 0%, rgba(0,0,0,0) 60%);
          animation: pulse-glow 10s infinite alternate;
          pointer-events: none;
        }

        @keyframes pulse-glow {
          0% { transform: scale(1); opacity: 0.5; }
          100% { transform: scale(1.2); opacity: 0.8; }
        }

        .hero-content {
          position: relative;
          z-index: 2;
          max-width: 600px;
        }

        .hero-tag {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(255, 71, 87, 0.2);
          color: #ff4757;
          padding: 6px 12px;
          border-radius: 30px;
          font-weight: 700;
          font-size: 0.8rem;
          margin-bottom: 16px;
          border: 1px solid rgba(255, 71, 87, 0.3);
        }

        .hero-title {
          font-size: 3rem;
          font-weight: 800;
          line-height: 1.1;
          margin-bottom: 16px;
          background: linear-gradient(to right, #ffffff, #a0aec0);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .hero-desc {
          font-size: 1.1rem;
          color: rgba(255,255,255,0.7);
          margin-bottom: 24px;
        }

        .btn-glow {
          background: #4e3eff;
          color: white;
          padding: 12px 28px;
          border-radius: 12px;
          font-weight: 600;
          border: none;
          cursor: pointer;
          box-shadow: 0 0 20px rgba(78, 62, 255, 0.4);
          transition: all 0.3s;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        .btn-glow:hover {
          transform: translateY(-2px);
          box-shadow: 0 0 30px rgba(78, 62, 255, 0.6);
        }

        .grid-layout {
          display: grid;
          grid-template-columns: 2fr 1.2fr;
          gap: 24px;
        }

        .section-header-styled {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
        }

        .section-title {
          font-size: 1.4rem;
          font-weight: 700;
          color: var(--text-dark);
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .tournament-cards {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 20px;
        }

        .t-card-glass {
          background: var(--bg-card);
          border-radius: 20px;
          overflow: hidden;
          border: 1px solid var(--border-color);
          transition: 0.3s;
          position: relative;
          display: flex;
          flex-direction: column;
        }

        .t-card-glass:hover {
          transform: translateY(-5px);
          box-shadow: 0 15px 30px rgba(0,0,0,0.1);
          border-color: var(--primary);
        }

        .t-img-area {
          height: 160px;
          background-size: cover;
          background-position: center;
          position: relative;
        }

        .t-img-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(to top, rgba(0,0,0,0.8), transparent);
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 16px;
        }

        .t-status-badge {
          position: absolute;
          top: 12px;
          right: 12px;
          padding: 6px 12px;
          border-radius: 8px;
          font-size: 0.7rem;
          font-weight: 800;
          background: rgba(255,255,255,0.95);
          color: #000;
          box-shadow: 0 4px 10px rgba(0,0,0,0.2);
        }
        
        .t-status-badge.em_andamento { color: #00d09c; }
        .t-status-badge.finalizado { color: var(--text-gray); }
        .t-status-badge.disponivel { color: #8e44ad; }

        .t-body {
          padding: 20px;
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .t-name {
          font-weight: 700;
          font-size: 1.1rem;
          margin-bottom: 8px;
          color: var(--text-dark);
        }

        .t-description {
          font-size: 0.9rem;
          color: var(--text-gray);
          margin-bottom: 20px;
          line-height: 1.5;
          flex: 1;
        }

        .t-btn-outline {
          width: 100%;
          padding: 10px;
          border-radius: 10px;
          border: 2px solid var(--border-color);
          background: transparent;
          color: var(--text-dark);
          font-weight: 600;
          cursor: pointer;
          transition: 0.2s;
        }

        .t-btn-outline:hover {
          border-color: var(--primary);
          color: var(--primary);
          background: rgba(78, 62, 255, 0.05);
        }

        .ranking-container {
          background: var(--bg-card);
          border-radius: 24px;
          border: 1px solid var(--border-color);
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        .ranking-header-bg {
          background: linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 100%);
          padding: 24px;
          color: white;
          position: relative;
          overflow: hidden;
        }
        
        .ranking-header-content {
          position: relative;
          z-index: 2;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .ranking-list {
          padding: 0;
          margin: 0;
          list-style: none;
        }

        .rank-row-modern {
          display: flex;
          align-items: center;
          padding: 16px 20px;
          border-bottom: 1px solid var(--border-color);
          transition: background 0.2s;
        }

        .rank-row-modern:hover {
          background: var(--hover-bg);
        }

        .rank-pos-box {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 1rem;
          border-radius: 8px;
          margin-right: 16px;
          flex-shrink: 0;
        }
        
        .pos-1 { background: linear-gradient(135deg, #FFD700 0%, #FDB931 100%); color: #fff; box-shadow: 0 4px 10px rgba(253, 185, 49, 0.4); }
        .pos-2 { background: linear-gradient(135deg, #E0E0E0 0%, #BDBDBD 100%); color: #fff; }
        .pos-3 { background: linear-gradient(135deg, #CD7F32 0%, #A0522D 100%); color: #fff; }
        .pos-n { color: var(--text-gray); background: var(--border-color); font-size: 0.9rem; }

        .rank-avatar-box {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          margin-right: 16px;
          flex-shrink: 0;
          overflow: hidden;
          background: var(--border-color);
          position: relative;
        }

        .rank-avatar-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .rank-player-info {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .rank-name-txt {
          font-weight: 700;
          color: var(--text-dark);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font-size: 1rem;
          margin-bottom: 4px;
        }

        .rank-discord-txt {
          color: var(--text-gray);
          font-size: 0.8rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .rank-score-box {
          background: rgba(78, 62, 255, 0.1);
          padding: 6px 12px;
          border-radius: 8px;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          flex-shrink: 0;
          margin-left: 10px;
        }

        .score-val {
          color: var(--primary);
          font-weight: 800;
          font-size: 1rem;
        }

        .score-label {
          font-size: 0.65rem;
          text-transform: uppercase;
          color: var(--text-gray);
          letter-spacing: 0.5px;
        }

        .load-more-strip {
          padding: 15px;
          text-align: center;
          cursor: pointer;
          color: var(--text-gray);
          font-size: 0.9rem;
          font-weight: 600;
          transition: 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }

        .load-more-strip:hover {
          background: var(--hover-bg);
          color: var(--primary);
        }

        .page-content { padding: 40px; }
        .table-container {
          background-color: var(--bg-card);
          border-radius: 24px;
          border: 1px solid var(--border-color);
          overflow: hidden;
          margin-top: 24px;
          box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.05);
        }
        .custom-table { width: 100%; border-collapse: collapse; }
        .custom-table th, .custom-table td {
          padding: 16px 24px;
          text-align: left;
          border-bottom: 1px solid var(--border-color);
          vertical-align: middle;
        }
        .custom-table th {
          background-color: var(--hover-bg);
          color: var(--text-gray);
          font-weight: 700;
          font-size: 0.8rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .custom-table td { color: var(--text-dark); font-size: 0.95rem; }
        .back-button {
          display: flex; align-items: center; gap: 8px;
          color: var(--text-gray); font-size: 0.95rem;
          margin-bottom: 1.5rem; cursor: pointer;
          border: none; background: none; padding: 0;
          font-weight: 600;
          transition: color 0.2s;
        }
        .back-button:hover { color: var(--primary); }
        .action-area { display: flex; gap: 12px; flex-wrap: wrap; justify-content: flex-end; }
        .btn-action {
          display: flex; align-items: center; gap: 8px;
          padding: 10px 20px; border-radius: 12px;
          font-weight: 600; font-size: 0.9rem;
          cursor: pointer; border: none; transition: all 0.2s;
        }
        .btn-add { background: var(--primary); color: white; box-shadow: 0 4px 12px rgba(78, 62, 255, 0.3); }
        .btn-add:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(78, 62, 255, 0.4); }
        .btn-utility { background: var(--bg-card); color: var(--text-dark); border: 1px solid var(--border-color); }
        .btn-utility:hover { background: var(--hover-bg); border-color: var(--primary); }
        .btn-pdf { background: #0ea5e9; color: white; box-shadow: 0 4px 12px rgba(14, 165, 233, 0.3); }
        .btn-pdf:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(14, 165, 233, 0.4); }
        
        .bracket-cta-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 5rem 3rem;
            background: var(--bg-card);
            border: 2px dashed var(--border-color);
            border-radius: 24px;
            margin-top: 2rem;
            text-align: center;
            transition: 0.3s;
        }
        .bracket-cta-container:hover { border-color: var(--primary); background: rgba(78, 62, 255, 0.02); }
        .bracket-cta-icon {
            color: var(--primary);
            margin-bottom: 1.5rem;
            opacity: 0.8;
            filter: drop-shadow(0 0 10px rgba(78,62,255,0.4));
        }
        .bracket-cta-title { font-size: 1.8rem; font-weight: 800; margin-bottom: 0.8rem; color: var(--text-dark); }
        .bracket-cta-text { color: var(--text-gray); margin-bottom: 2rem; max-width: 500px; font-size: 1.1rem; line-height: 1.6; }
        
        .clube-img-td { width: 32px; height: 32px; object-fit: contain; margin-right: 16px; }
        .legend-container {
          display: flex; flex-wrap: wrap; gap: 16px; margin-top: 24px; padding: 20px;
          background: var(--bg-card); border-radius: 16px; border: 1px solid var(--border-color);
        }
        .legend-item { display: flex; align-items: center; gap: 10px; font-size: 0.9rem; font-weight: 600; color: var(--text-gray); }
        .legend-color { width: 16px; height: 16px; border-radius: 4px; }
        
        .skeleton {
          background: linear-gradient(90deg, var(--hover-bg) 25%, var(--border-color) 50%, var(--hover-bg) 75%);
          background-size: 200% 100%;
          animation: shimmer 1.5s infinite;
          border-radius: 6px;
        }
        @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

        .analise-container {
          margin-top: 32px;
          background: var(--bg-card);
          border-radius: 24px;
          border: 1px solid var(--border-color);
          overflow: hidden;
          box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.05);
        }
        .analise-header {
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          padding: 24px 28px;
          color: white;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }
        .analise-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .analise-header-icon {
          width: 44px; height: 44px;
          border-radius: 12px;
          background: rgba(255,255,255,0.12);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .analise-header-title { font-size: 1.2rem; font-weight: 800; }
        .analise-header-sub { font-size: 0.8rem; color: rgba(255,255,255,0.65); margin-top: 2px; }
        .analise-favorito-badge {
          display: flex; align-items: center; gap: 8px;
          background: rgba(255,255,255,0.1);
          padding: 8px 16px;
          border-radius: 30px;
          font-size: 0.85rem;
          font-weight: 700;
        }
        .analise-body { padding: 24px 28px; }
        .analise-empty-state {
          display: flex; flex-direction: column; align-items: center; text-align: center;
          padding: 40px 20px; gap: 12px;
        }
        .analise-empty-icon {
          width: 56px; height: 56px; border-radius: 50%;
          background: var(--hover-bg);
          display: flex; align-items: center; justify-content: center;
          color: var(--primary);
        }
        .prob-bar-track {
          width: 100%; height: 8px; border-radius: 6px;
          background: var(--hover-bg); overflow: hidden;
        }
        .prob-bar-fill { height: 100%; border-radius: 6px; transition: width 0.4s ease; }
        .spin { animation: spin-anim 1s linear infinite; }
        @keyframes spin-anim { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        .parecer-divider {
          border-top: 1px solid var(--border-color);
          margin: 24px 0;
          padding-top: 24px;
        }
        .parecer-subtitle {
          font-size: 1rem;
          font-weight: 800;
          color: var(--text-dark);
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 16px;
        }
        .situacao-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 12px;
          margin-bottom: 8px;
        }
        .situacao-card {
          border-radius: 14px;
          padding: 14px 16px;
          background: var(--hover-bg);
          border-left: 4px solid var(--border-color);
        }
        .situacao-card.em-disputa {
          opacity: 0.85;
        }
        .situacao-status-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.7rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.03em;
          padding: 3px 10px;
          border-radius: 20px;
          margin-bottom: 8px;
        }
        .situacao-nome { font-weight: 700; font-size: 0.95rem; color: var(--text-dark); margin-bottom: 2px; }
        .situacao-msg { font-size: 0.82rem; color: var(--text-gray); line-height: 1.4; }
        .jogo-decisivo-card {
          border-radius: 16px;
          border: 1px solid var(--border-color);
          padding: 16px 20px;
          margin-bottom: 12px;
        }
        .jogo-decisivo-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 12px;
        }
        .jogo-decisivo-titulo { font-weight: 700; font-size: 1rem; color: var(--text-dark); }
        .impacto-badge {
          font-size: 0.7rem;
          font-weight: 800;
          text-transform: uppercase;
          padding: 4px 10px;
          border-radius: 20px;
        }
        .impacto-alto { background: rgba(239, 68, 68, 0.15); color: #ef4444; }
        .impacto-medio { background: rgba(245, 158, 11, 0.15); color: #f59e0b; }
        .cenario-row {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 0.85rem;
          padding: 8px 0;
          border-top: 1px solid var(--border-color);
        }
        .cenario-time-nome { font-weight: 600; color: var(--text-dark); min-width: 140px; }
        .cenario-metrica { font-size: 0.72rem; color: var(--text-gray); text-transform: uppercase; letter-spacing: 0.03em; }
        .cenario-valores { display: flex; gap: 14px; flex-wrap: wrap; margin-left: auto; }
        .cenario-valor { display: flex; flex-direction: column; align-items: center; min-width: 60px; }
        .cenario-valor-label { font-size: 0.65rem; color: var(--text-gray); text-transform: uppercase; }
        .cenario-valor-num { font-weight: 800; font-size: 0.9rem; }

        .clas-tag {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.75rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #f59e0b;
          background: rgba(245, 158, 11, 0.15);
          padding: 3px 10px;
          border-radius: 20px;
          margin-left: 8px;
        }
        .clas-container {
          background: var(--bg-card);
          border-radius: 24px;
          border: 1px solid var(--border-color);
          overflow: hidden;
          box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.05);
          margin-bottom: 8px;
        }
        .clas-header {
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          padding: 24px 28px;
          color: white;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
        }
        .clas-header-left { display: flex; align-items: center; gap: 12px; }
        .clas-header-icon {
          width: 44px; height: 44px;
          border-radius: 12px;
          background: rgba(255,255,255,0.12);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .clas-header-title { font-size: 1.2rem; font-weight: 800; }
        .clas-header-sub { font-size: 0.8rem; color: rgba(255,255,255,0.65); margin-top: 2px; }
        .clas-header-actions { display: flex; gap: 8px; flex-wrap: wrap; }
        .clas-btn-header {
          display: flex; align-items: center; gap: 6px;
          padding: 8px 14px; border-radius: 10px;
          font-weight: 600; font-size: 0.82rem;
          cursor: pointer; transition: all 0.2s;
          color: white;
          background: rgba(255,255,255,0.12);
          border: 1px solid rgba(255,255,255,0.2);
        }
        .clas-btn-header:hover { background: rgba(255,255,255,0.22); }
        .clas-btn-header:disabled { opacity: 0.6; cursor: not-allowed; }
        .clas-btn-finalizar {
          background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
          border-color: rgba(245, 158, 11, 0.6);
          box-shadow: 0 4px 12px rgba(245, 158, 11, 0.35);
        }
        .clas-btn-finalizar:hover {
          background: linear-gradient(135deg, #fbbf24 0%, #d97706 100%);
          transform: translateY(-1px);
        }
        .clas-body { padding: 8px 0 0 0; }
        .clas-table-wrap { overflow-x: auto; }
        .clas-row { cursor: pointer; transition: background 0.2s; border-left: 6px solid transparent; }
        .clas-row:hover { background: var(--hover-bg); }
        .clas-row-classificada { border-left-color: #10b981; }
        .clas-pos { font-weight: 800; text-align: center; }
        .clas-equipe-cell { display: flex; align-items: center; gap: 14px; }
        .clas-avatar { object-fit: cover; flex-shrink: 0; background: var(--border-color); }
        .clas-avatar-fallback {
          display: flex; align-items: center; justify-content: center;
          font-weight: 800; color: var(--primary);
          background: rgba(78, 62, 255, 0.12);
        }
        .clas-equipe-nome { font-weight: 800; font-size: 1rem; color: var(--text-dark); }
        .clas-equipe-sub {
          font-size: 0.75rem; color: var(--text-gray); font-weight: 500;
          display: flex; align-items: center; gap: 4px;
        }
        .clas-chevron { transition: transform 0.2s; color: var(--text-gray); }
        .clas-chevron.aberto { transform: rotate(90deg); }
        .clas-membros-row td { background: var(--hover-bg); padding: 0 !important; }
        .clas-membros { padding: 8px 24px 16px 24px; }
        .clas-membros-table { width: 100%; border-collapse: collapse; }
        .clas-membros-table th {
          font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.05em;
          color: var(--text-gray); font-weight: 700;
          padding: 8px 10px; text-align: center; border-bottom: 1px solid var(--border-color);
        }
        .clas-membros-table td {
          padding: 8px 10px; text-align: center; font-size: 0.88rem;
          border-bottom: 1px solid var(--border-color); color: var(--text-dark);
        }
        .clas-membros-table th:first-child, .clas-membros-table td:first-child { text-align: left; }
        .clas-membro-nome { display: flex; align-items: center; gap: 8px; font-weight: 700; }
        .clas-chip-equipe {
          display: inline-flex; align-items: center; gap: 6px;
          font-size: 0.75rem; font-weight: 700;
          padding: 3px 10px; border-radius: 20px;
          background: rgba(78, 62, 255, 0.1); color: var(--primary);
          max-width: 160px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .clas-validacao {
          margin: 16px 28px 0 28px;
          padding: 12px 16px;
          border-radius: 12px;
          font-size: 0.88rem;
          line-height: 1.5;
        }
        .clas-validacao.ok { background: rgba(16, 185, 129, 0.12); color: #10b981; font-weight: 600; }
        .clas-validacao.erro { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
        .clas-validacao ul { margin: 6px 0 0 18px; padding: 0; }
        .clas-legenda {
          padding: 12px 28px 16px 28px;
          font-size: 0.8rem;
          color: var(--text-gray);
          display: flex; flex-wrap: wrap; gap: 16px; align-items: center;
        }
        .clas-empty {
          display: flex; flex-direction: column; align-items: center; text-align: center;
          padding: 40px 20px; gap: 12px;
        }

        @media (max-width: 1100px) {
          .grid-layout {
            grid-template-columns: 1fr;
          }
          
          .hero-section {
            flex-direction: column;
            align-items: flex-start;
            padding: 30px;
          }
          
          .hero-content {
            max-width: 100%;
            margin-bottom: 20px;
          }

          .hero-title {
            font-size: 2rem;
          }

          .rank-avatar-box {
            width: 40px;
            height: 40px;
            margin-right: 12px;
          }

          .rank-pos-box {
            width: 28px;
            height: 28px;
            font-size: 0.9rem;
            margin-right: 12px;
          }
        }
        
        @media (max-width: 768px) {
          .page-content { padding: 20px; }
          .custom-table th, .custom-table td { padding: 12px; font-size: 0.85rem; }
          .action-area { justify-content: stretch; width: 100%; }
          .btn-action { flex: 1; justify-content: center; }
          .hide-mobile { display: none; }
          .analise-header { flex-direction: column; align-items: flex-start; }
          .clas-header { flex-direction: column; align-items: flex-start; }
          .clas-membros { padding: 8px 12px 16px 12px; }
          .clas-validacao { margin: 16px 16px 0 16px; }
          .clas-legenda { padding: 12px 16px 16px 16px; }
        }
      `}</style>

      <div>
          <button onClick={() => navigate(`/${temporadaId}/${torneioId}/fases`)} className="back-button">
            <ArrowLeft size={18} /> Voltar para Fases
          </button>

          <div style={{ marginBottom: '2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              {isLoadingFase ? (
                <>
                  <div className="skeleton" style={{ width: '300px', height: '42px', marginBottom: '12px' }}></div>
                  <div className="skeleton" style={{ width: '200px', height: '20px' }}></div>
                </>
              ) : (
                <>
                  <h2 style={{ fontSize: '2.2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-dark)', lineHeight: '1.1' }}>
                    {fase?.nome}
                    {fase?.tipoTorneio === 'MATA_MATA' && <GitBranch size={28} color="var(--primary)" />}
                    {fase?.tipoTorneio === 'PONTOS_CORRIDOS' && <TrendingUp size={28} color="#10b981" />}
                    {fase?.tipoTorneio === 'GRUPOS' && <LayoutDashboard size={28} color="#f59e0b" />}
                  </h2>
                  <p style={{ color: 'var(--text-gray)', fontSize: '1rem', marginTop: '8px', fontWeight: 500 }}>
                    <span style={{color: 'var(--primary)'}}>{fase?.torneioNome}</span> • {fase?.tipoTorneio?.replace('_', ' ')}
                    {ehClas && (
                      <span className="clas-tag"><Users size={12} /> Clãs</span>
                    )}
                  </p>
                </>
              )}
            </div>

            <div className="action-area">
              {fase?.tipoTorneio !== 'MATA_MATA' && (
                <button 
                  className="btn-action btn-pdf" 
                  onClick={handleExportarPdf} 
                  disabled={gerandoPdf}
                  title="Baixar Relatório em PDF"
                >
                  {gerandoPdf ? <div className="spinner-mini"></div> : <FileText size={18} />}
                  Relatório
                </button>
              )}

              {isAdmin && (
                <>
                  <button className="btn-action btn-add" onClick={() => setShowAddPlayerPopup(true)}>
                    <Plus size={18} /> Add Jogador
                  </button>
                </>
              )}

              {isProprietario && (
                <>
                  {fase?.tipoTorneio === 'MATA_MATA' ? (
                    <>
                      <button className="btn-action btn-utility" onClick={() => setShowCopaRealPopup(true)}>
                        <Crown size={18} color="#f59e0b" /> Sorteio Real
                      </button>
                      <button className="btn-action btn-utility" onClick={() => setShowSorteioPopup(true)}>
                        <Dices size={18} /> Sorteio Elim.
                      </button>
                      <button className="btn-action btn-utility" onClick={() => setShowCopaLigaPopup(true)}>
                        <Trophy size={18} color="#8b5cf6" /> Sorteio Copa Liga
                      </button>
                    </>
                  ) : (
                    <>
                      <button 
                        className="btn-action btn-utility" 
                        onClick={() => setShowColorirPopup(true)} 
                        style={{ color: '#6366f1', borderColor: 'rgba(99, 102, 241, 0.3)' }}
                      >
                        <Palette size={18} /> Zonas
                      </button>
                      <button className="btn-action btn-utility" onClick={() => setShowSorteioPopup(true)}>
                        <Dices size={18} /> {ehGrupos ? 'Grupos' : 'Sortear'}
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          {!isLoadingFase && fase?.tipoTorneio === 'MATA_MATA' ? (
            <div className="bracket-cta-container">
              <GitBranch size={80} className="bracket-cta-icon" />
              <h3 className="bracket-cta-title">Visualização de Chaveamento</h3>
              <p className="bracket-cta-text">
                Esta fase é disputada em formato eliminatório. Acesse a tela de chaveamento interativo para ver os confrontos, atualizar resultados e acompanhar o caminho dos times até a grande final.
              </p>
              {ehMataMataClas && (
                <p className="bracket-cta-text" style={{ marginTop: '-1rem' }}>
                  Torneio dos Clãs: os melhores de cada equipe ficam em lados opostos da chave, em jogos de ida e volta.
                </p>
              )}
              
              <div style={{display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center'}}>
                <button 
                  className="btn-action btn-add" 
                  style={{ fontSize: '1.1rem', padding: '14px 32px' }}
                  onClick={() => navigate(`/${temporadaId}/torneio/${torneioId}/fase/${faseId}/bracket`)}
                >
                  Ver Chaveamento <ChevronRight size={20} />
                </button>
                
                <button 
                    className="btn-action btn-utility"
                    style={{ fontSize: '1rem', padding: '14px 24px' }}
                    onClick={() => navigate(`/${temporadaId}/torneio/${torneioId}/fase/${faseId}/rodadas`)}
                >
                    <CalendarDays size={20} /> Ver Lista de Partidas
                </button>
              </div>
            </div>
          ) : (
            <>
              {ehLigaClas && (
                <div className="clas-container">
                  <div className="clas-header">
                    <div className="clas-header-left">
                      <div className="clas-header-icon">
                        <Users size={22} />
                      </div>
                      <div>
                        <div className="clas-header-title">Classificação das Equipes</div>
                        <div className="clas-header-sub">
                          Pontos coletivos · as 2 melhores equipes avançam ao mata-mata
                        </div>
                      </div>
                    </div>

                    {podeGerirEquipes && (
                      <div className="clas-header-actions">
                        <button className="clas-btn-header" onClick={() => setShowCriarEquipePopup(true)}>
                          <Plus size={15} /> Nova Equipe
                        </button>
                        <button className="clas-btn-header" onClick={() => setShowMembroEquipePopup(true)}>
                          <UserPlus size={15} /> Add à Equipe
                        </button>
                        <button className="clas-btn-header" onClick={() => setShowCapitaoPopup(true)}>
                          <Crown size={15} color="#FFD700" /> Capitão
                        </button>
                        <button
                          className="clas-btn-header"
                          onClick={() => validarElencoMutation.mutate()}
                          disabled={validarElencoMutation.isPending}
                        >
                          {validarElencoMutation.isPending ? (
                            <RefreshCw size={15} className="spin" />
                          ) : (
                            <ClipboardCheck size={15} />
                          )}
                          Validar elenco
                        </button>
                        <button
                          className="clas-btn-header clas-btn-finalizar"
                          onClick={() => setShowFinalizarLigaPopup(true)}
                          disabled={!liderLiga}
                          title="Finalizar a liga e conceder o título à equipe campeã"
                        >
                          <Trophy size={15} /> Finalizar liga
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="clas-body">
                    {validacaoElenco && (
                      validacaoElenco.length === 0 ? (
                        <div className="clas-validacao ok">
                          Elenco válido: as equipes estão prontas para a geração das rodadas.
                        </div>
                      ) : (
                        <div className="clas-validacao erro">
                          Ajuste antes de gerar as rodadas:
                          <ul>
                            {validacaoElenco.map((msg, i) => (
                              <li key={i}>{msg}</li>
                            ))}
                          </ul>
                        </div>
                      )
                    )}

                    {isLoadingTabelao && tabelaoEquipes.length === 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '24px 28px' }}>
                        {Array(3).fill(0).map((_, i) => (
                          <div key={i} className="skeleton" style={{ width: '100%', height: '48px' }}></div>
                        ))}
                      </div>
                    ) : tabelaoEquipes.length === 0 ? (
                      <div className="clas-empty">
                        <div className="analise-empty-icon">
                          <Users size={26} />
                        </div>
                        <p style={{ fontWeight: 600, color: 'var(--text-dark)', fontSize: '1rem' }}>
                          Nenhuma equipe com jogadores nesta fase.
                        </p>
                        <p style={{ color: 'var(--text-gray)', fontSize: '0.9rem', maxWidth: '420px' }}>
                          {equipes.length === 0
                            ? 'Crie as equipes do torneio e depois inclua os jogadores no elenco de cada uma.'
                            : 'As equipes já existem. Inclua os jogadores da fase no elenco de cada uma.'}
                        </p>
                      </div>
                    ) : (
                      <div className="clas-table-wrap">
                        <table className="custom-table">
                          <thead>
                            <tr>
                              <th style={{ width: '60px', textAlign: 'center' }}>#</th>
                              <th>Equipe</th>
                              <th style={{ textAlign: 'center' }}>Pts</th>
                              <th style={{ textAlign: 'center' }}>V</th>
                              <th className="hide-mobile" style={{ textAlign: 'center' }}>GP</th>
                              <th style={{ textAlign: 'center' }}>SG</th>
                              <th className="hide-mobile" style={{ textAlign: 'center' }}>Cartões</th>
                              <th style={{ width: '40px' }}></th>
                            </tr>
                          </thead>
                          <tbody>
                            {tabelaoEquipes.map((t) => {
                              const c = t.classificacao;
                              const resumo = equipePorId.get(c.equipeId);
                              const aberto = equipeExpandida === c.equipeId;
                              const capitaoNome =
                                resumo?.capitaoNome ?? t.membros.find((m) => m.capitao)?.nome ?? '—';

                              return (
                                <Fragment key={c.equipeId}>
                                  <tr
                                    className={`clas-row ${c.posicao <= 2 ? 'clas-row-classificada' : ''}`}
                                    onClick={() => setEquipeExpandida(aberto ? null : c.equipeId)}
                                  >
                                    <td className="clas-pos" style={{ color: c.posicao <= 3 ? 'var(--text-dark)' : 'var(--text-gray)' }}>
                                      {c.posicao}º
                                    </td>
                                    <td>
                                      <div className="clas-equipe-cell">
                                        <EquipeAvatar nome={c.nome} imagem={resumo?.imagem} />
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                          <span className="clas-equipe-nome">{c.nome}</span>
                                          <span className="clas-equipe-sub">
                                            <Crown size={11} color="#f59e0b" /> {capitaoNome} · {t.membros.length} jogadores
                                          </span>
                                        </div>
                                      </div>
                                    </td>
                                    <td style={{ fontWeight: 800, color: 'var(--primary)', fontSize: '1.05rem', textAlign: 'center' }}>
                                      {c.pontos}
                                    </td>
                                    <td style={{ textAlign: 'center' }}>{c.vitorias}</td>
                                    <td className="hide-mobile" style={{ textAlign: 'center' }}>{c.golsPro}</td>
                                    <td style={{ textAlign: 'center', fontWeight: 700, color: corSaldo(c.saldoGols) }}>
                                      {formatarSaldo(c.saldoGols)}
                                    </td>
                                    <td className="hide-mobile" style={{ textAlign: 'center' }}>{c.cartoes}</td>
                                    <td>
                                      <ChevronRight size={18} className={`clas-chevron ${aberto ? 'aberto' : ''}`} />
                                    </td>
                                  </tr>

                                  {aberto && (
                                    <tr className="clas-membros-row">
                                      <td colSpan={8}>
                                        <div className="clas-membros">
                                          <table className="clas-membros-table">
                                            <thead>
                                              <tr>
                                                <th>Jogador</th>
                                                <th>Clube</th>
                                                <th>Pts</th>
                                                <th>J</th>
                                                <th>V</th>
                                                <th>E</th>
                                                <th>D</th>
                                                <th>SG</th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {t.membros.map((m) => (
                                                <tr key={m.participacaoId}>
                                                  <td>
                                                    <div className="clas-membro-nome">
                                                      {m.nome}
                                                      {m.capitao && <Crown size={13} color="#f59e0b" />}
                                                    </div>
                                                  </td>
                                                  <td style={{ color: 'var(--text-gray)' }}>{m.clubeNome}</td>
                                                  <td style={{ fontWeight: 800, color: 'var(--primary)' }}>{m.pontos}</td>
                                                  <td>{m.partidasJogadas}</td>
                                                  <td>{m.vitorias}</td>
                                                  <td>{m.empates}</td>
                                                  <td>{m.derrotas}</td>
                                                  <td style={{ fontWeight: 700, color: corSaldo(m.saldoGols) }}>
                                                    {formatarSaldo(m.saldoGols)}
                                                  </td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="clas-legenda">
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className="legend-color" style={{ backgroundColor: '#10b981' }}></span>
                        Avançam ao mata-mata
                      </span>
                      <span>
                        Desempate: pontos, saldo de gols, gols marcados, vitórias, menos cartões e melhor posição individual na liga.
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {ehGrupos ? (
                <SecaoGrupos
                  key={gruposVersao}
                  faseId={faseId || ''}
                  isAdmin={isAdmin}
                  esconderConfigurar
                />
              ) : (
                <div className="table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th style={{ width: '60px', textAlign: 'center' }}>#</th>
                        <th>Participante</th>
                        {ehLigaClas && <th className="hide-mobile">Equipe</th>}
                        <th style={{ textAlign: 'center' }}>Pts</th>
                        <th style={{ textAlign: 'center' }}>J</th>
                        <th style={{ textAlign: 'center' }}>V</th>
                        <th style={{ textAlign: 'center' }}>E</th>
                        <th style={{ textAlign: 'center' }}>D</th>
                        <th className="hide-mobile" style={{ textAlign: 'center' }}>GP</th>
                        <th className="hide-mobile" style={{ textAlign: 'center' }}>GC</th>
                        <th style={{ textAlign: 'center' }}>SG</th>
                        {isAdmin && <th style={{ textAlign: 'center', width: '60px' }}>Ações</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {isLoadingParticipantes ? renderSkeletons() : (
                        <>
                          {filteredParticipantes.map((p) => {
                            const equipeDoJogador = p.id ? equipePorParticipacao.get(p.id) : undefined;
                            return (
                              <tr
                                key={p.jogadorClubeId}
                                style={{ 
                                    borderLeft: (p.zonaCor && p.zonaCor !== '#FFFFFF') ? `6px solid ${p.zonaCor}` : '6px solid transparent',
                                    backgroundColor: (currentUser && p.nomeJogador === currentUser.nome) ? 'rgba(78, 62, 255, 0.05)' : 'transparent'
                                }}
                              >
                                <td style={{ fontWeight: '800', textAlign: 'center', color: (p.posicao <= 3) ? 'var(--text-dark)' : 'var(--text-gray)' }}>
                                    {p.posicao}º
                                </td>
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center' }}>
                                    <img 
                                        src={p.imagemClube} 
                                        alt={p.nomeClube} 
                                        className="clube-img-td" 
                                        onError={(e) => {
                                            (e.target as HTMLImageElement).src = 'https://via.placeholder.com/32?text=?';
                                        }}
                                    />
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                      <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{p.nomeJogador}</span>
                                      <span style={{ fontSize: '0.75rem', color: 'var(--text-gray)', fontWeight: 500 }}>{p.nomeClube}</span>
                                    </div>
                                  </div>
                                </td>
                                {ehLigaClas && (
                                  <td className="hide-mobile">
                                    {equipeDoJogador ? (
                                      <span className="clas-chip-equipe" title={equipeDoJogador.nome}>
                                        {equipeDoJogador.nome}
                                      </span>
                                    ) : (
                                      <span style={{ color: 'var(--text-gray)' }}>—</span>
                                    )}
                                  </td>
                                )}
                                <td style={{ fontWeight: '800', color: 'var(--primary)', fontSize: '1rem', textAlign: 'center' }}>{p.pontos}</td>
                                <td style={{ textAlign: 'center' }}>{p.jogos}</td>
                                <td style={{ textAlign: 'center' }}>{p.vitorias}</td>
                                <td style={{ textAlign: 'center' }}>{p.empates}</td>
                                <td style={{ textAlign: 'center' }}>{p.derrotas}</td>
                                <td className="hide-mobile" style={{ textAlign: 'center' }}>{p.golsPro}</td>
                                <td className="hide-mobile" style={{ textAlign: 'center' }}>{p.golsContra}</td>
                                <td style={{ 
                                    fontWeight: '700', 
                                    textAlign: 'center',
                                    color: p.saldoGols > 0 ? '#10b981' : p.saldoGols < 0 ? '#ef4444' : 'var(--text-gray)' 
                                }}>
                                  {p.saldoGols > 0 ? `+${p.saldoGols}` : p.saldoGols}
                                </td>
                                {isAdmin && (
                                    <td style={{ textAlign: 'center' }}>
                                        <button 
                                            onClick={() => {
                                              if(!p.id) {
                                                alert("ID de participação não encontrado. Tente atualizar a página.");
                                                return;
                                              }
                                              setPunicaoTarget({
                                                id: p.id,
                                                nome: p.nomeJogador,
                                                clube: p.nomeClube
                                              });
                                            }}
                                            title="Punir jogador nesta fase"
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                cursor: 'pointer',
                                                color: '#ef4444',
                                                padding: '6px',
                                                borderRadius: '6px',
                                                transition: 'background 0.2s'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
                                            onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                                        >
                                            <Gavel size={18} />
                                        </button>
                                    </td>
                                )}
                              </tr>
                            );
                          })}
                          {filteredParticipantes.length === 0 && !isLoadingParticipantes && (
                            <tr>
                              <td colSpan={colunasTabela} style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-gray)' }}>
                                <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px'}}>
                                  <div style={{background: 'var(--hover-bg)', padding: '20px', borderRadius: '50%'}}>
                                      <AlertCircle size={40} style={{ opacity: 0.5 }} />
                                  </div>
                                  <p style={{fontSize: '1.1rem', fontWeight: 500}}>Nenhum participante encontrado nesta fase.</p>
                                  {isAdmin && (
                                      <button className="btn-action btn-add" onClick={() => setShowAddPlayerPopup(true)}>
                                          Adicionar Primeiro Jogador
                                      </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {!isLoadingParticipantes && legendas.length > 0 && (
                <div className="legend-container">
                  {legendas.map(([nome, cor]) => (
                    <div key={nome} className="legend-item">
                      <div className="legend-color" style={{ backgroundColor: cor, boxShadow: `0 2px 5px ${cor}66` }}></div>
                      <span>{nome}</span>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'flex-end' }}>
                <button 
                  className="btn-action btn-utility"
                  onClick={() => navigate(`/${temporadaId}/torneio/${torneioId}/fase/${faseId}/rodadas`)}
                  style={{padding: '12px 24px', fontSize: '1rem'}}
                >
                  <CalendarDays size={20} /> Gerenciar Rodadas e Partidas
                </button>
              </div>
            </>
          )}

          {!servicoAnaliseIndisponivel && (analise || analiseAindaNaoCalculada || isLoadingAnalise) && (
            <div className="analise-container">
              <div className="analise-header">
                <div className="analise-header-left">
                  <div className="analise-header-icon">
                    <Sparkles size={22} />
                  </div>
                  <div>
                    <div className="analise-header-title">Análise & Probabilidades</div>
                    {analise && (
                      <div className="analise-header-sub">
                        {analise.faseEncerrada ? 'Fase encerrada — resultado final' : `Atualizado em ${formatarDataHora(analise.calculadoEm)}`}
                        {' · '}{analise.numeroSimulacoes.toLocaleString('pt-BR')} simulações
                      </div>
                    )}
                    {!analise && isLoadingAnalise && (
                      <div className="analise-header-sub">Carregando projeções...</div>
                    )}
                  </div>
                </div>

                {analise?.favorito && (
                  <div className="analise-favorito-badge">
                    <Crown size={16} color="#FFD700" />
                    Favorito: {analise.favorito.nomeJogador} ({analise.favorito.nomeClube}) — {formatarPercentual(analise.favorito.probTitulo)}
                  </div>
                )}
              </div>

              <div className="analise-body">
                {isLoadingAnalise && !analise && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {Array(3).fill(0).map((_, i) => (
                      <div key={i} className="skeleton" style={{ width: '100%', height: '36px' }}></div>
                    ))}
                  </div>
                )}

                {analiseAindaNaoCalculada && (
                  <div className="analise-empty-state">
                    <div className="analise-empty-icon">
                      <Target size={26} />
                    </div>
                    <p style={{ fontWeight: 600, color: 'var(--text-dark)', fontSize: '1rem' }}>
                      Ainda não há análise calculada para esta fase.
                    </p>
                    {isDiretor ? (
                      <>
                        <p style={{ color: 'var(--text-gray)', fontSize: '0.9rem', maxWidth: '420px' }}>
                          Gere a primeira análise para começar a acompanhar favorito ao título, chances de classificação/rebaixamento e posição final projetada.
                        </p>
                        <button
                          className="btn-action btn-add"
                          onClick={() => gerarAnaliseMutation.mutate()}
                          disabled={gerarAnaliseMutation.isPending}
                          style={{ marginTop: '8px' }}
                        >
                          {gerarAnaliseMutation.isPending ? (
                            <>
                              <RefreshCw size={18} className="spin" /> Gerando análise...
                            </>
                          ) : (
                            <>
                              <Sparkles size={18} /> Gerar Análise desta Fase
                            </>
                          )}
                        </button>
                        {gerarAnaliseMutation.isError && (
                          <p style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '4px' }}>
                            Não foi possível gerar a análise agora. Tente novamente em instantes.
                          </p>
                        )}
                      </>
                    ) : (
                      <p style={{ color: 'var(--text-gray)', fontSize: '0.9rem' }}>
                        Peça a um Diretor para gerar a análise desta fase.
                      </p>
                    )}
                  </div>
                )}

                {analise && timesOrdenadosPorPosicao.length > 0 && (
                  <div className="table-container" style={{ marginTop: 0, boxShadow: 'none' }}>
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th style={{ width: '60px', textAlign: 'center' }}>Proj.</th>
                          <th>Participante</th>
                          <th style={{ textAlign: 'center' }}><Crown size={14} style={{ verticalAlign: 'middle' }} /> Título</th>
                          <th style={{ textAlign: 'center' }}><Shield size={14} style={{ verticalAlign: 'middle' }} /> Zona</th>
                          <th className="hide-mobile" style={{ textAlign: 'center' }}><ShieldAlert size={14} style={{ verticalAlign: 'middle' }} /> Rebaixamento</th>
                        </tr>
                      </thead>
                      <tbody>
                        {timesOrdenadosPorPosicao.map((t) => (
                          <tr key={t.jogadorClubeId}>
                            <td style={{ textAlign: 'center', fontWeight: 800 }}>
                              {t.posicaoMedia.toFixed(1)}º
                            </td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{t.nomeJogador}</span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-gray)', fontWeight: 500 }}>{t.nomeClube}</span>
                              </div>
                            </td>
                            <td style={{ minWidth: '140px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                                <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--primary)' }}>
                                  {formatarPercentual(t.probTitulo)}
                                </span>
                                <div className="prob-bar-track" style={{ maxWidth: '100px' }}>
                                  <div
                                    className="prob-bar-fill"
                                    style={{ width: `${Math.min(t.probTitulo * 100, 100)}%`, background: 'var(--primary)' }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              {t.probZona !== null ? (
                                <span style={{ fontWeight: 700, color: t.zonaCor || 'var(--text-dark)' }}>
                                  {formatarPercentual(t.probZona)}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--text-gray)' }}>—</span>
                              )}
                            </td>
                            <td className="hide-mobile" style={{ textAlign: 'center' }}>
                              {t.probRebaixamento !== null ? (
                                <span style={{ fontWeight: 700, color: t.probRebaixamento > 0.3 ? '#ef4444' : 'var(--text-gray)' }}>
                                  {formatarPercentual(t.probRebaixamento)}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--text-gray)' }}>—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {!parecerIndisponivel && parecer && (situacoesRelevantes.length > 0 || parecer.jogosDecisivos.length > 0) && (
                  <div className="parecer-divider">
                    {situacoesRelevantes.length > 0 && (
                      <>
                        <div className="parecer-subtitle">
                          <Target size={18} /> Situações Matemáticas
                        </div>
                        <div className="situacao-grid">
                          {situacoesRelevantes.map((s) => (
                            <div
                              key={s.jogadorClubeId}
                              className={`situacao-card ${s.status === 'EM_DISPUTA' ? 'em-disputa' : ''}`}
                              style={{ borderLeftColor: COR_STATUS[s.status] }}
                            >
                              <span
                                className="situacao-status-badge"
                                style={{ background: `${COR_STATUS[s.status]}22`, color: COR_STATUS[s.status] }}
                              >
                                {LABEL_STATUS[s.status]}
                              </span>
                              <div className="situacao-nome">{s.nomeJogador} · {s.nomeClube}</div>
                              <div className="situacao-msg">{s.mensagem}</div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {parecer.jogosDecisivos.length > 0 && (
                      <>
                        <div className="parecer-subtitle" style={{ marginTop: situacoesRelevantes.length > 0 ? '24px' : 0 }}>
                          <AlertCircle size={18} />
                          Jogos Decisivos {parecer.proximaRodada ? `da Rodada ${parecer.proximaRodada}` : ''}
                        </div>
                        {parecer.jogosDecisivos.map((jogo, idx) => (
                          <div key={jogo.partidaId || idx} className="jogo-decisivo-card">
                            <div className="jogo-decisivo-header">
                              <span className="jogo-decisivo-titulo">
                                {jogo.mandante} <span style={{ opacity: 0.5, fontWeight: 500 }}>x</span> {jogo.visitante}
                              </span>
                              <span className={`impacto-badge ${jogo.impacto === 'ALTO' ? 'impacto-alto' : 'impacto-medio'}`}>
                                Impacto {jogo.impacto === 'ALTO' ? 'Alto' : 'Médio'} · {formatarPercentual(jogo.variacaoMaxima)}
                              </span>
                            </div>
                            {jogo.times.map((t) => (
                              <div key={t.jogadorClubeId} className="cenario-row">
                                <span className="cenario-time-nome">{t.nomeJogador}</span>
                                <span className="cenario-metrica">{LABEL_METRICA[t.metrica]}</span>
                                <div className="cenario-valores">
                                  <div className="cenario-valor">
                                    <span className="cenario-valor-label">Vitória</span>
                                    <span className="cenario-valor-num" style={{ color: '#10b981' }}>{formatarPercentual(t.probSeVitoria)}</span>
                                  </div>
                                  <div className="cenario-valor">
                                    <span className="cenario-valor-label">Empate</span>
                                    <span className="cenario-valor-num" style={{ color: '#f59e0b' }}>{formatarPercentual(t.probSeEmpate)}</span>
                                  </div>
                                  <div className="cenario-valor">
                                    <span className="cenario-valor-label">Derrota</span>
                                    <span className="cenario-valor-num" style={{ color: '#ef4444' }}>{formatarPercentual(t.probSeDerrota)}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                )}

                {isDiretor && analise && !analise.faseEncerrada && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                    <button
                      className="btn-action btn-utility"
                      onClick={() => gerarAnaliseMutation.mutate()}
                      disabled={gerarAnaliseMutation.isPending}
                    >
                      <RefreshCw size={16} className={gerarAnaliseMutation.isPending ? 'spin' : ''} />
                      {gerarAnaliseMutation.isPending ? 'Recalculando...' : 'Recalcular agora'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

      {showAddPlayerPopup && (
        <PopupAdicionarJFase
          faseId={faseId || ''}
          temporadaId={temporadaId || ''}
          onClose={() => setShowAddPlayerPopup(false)}
          onSubmit={() => queryClient.invalidateQueries({ queryKey: ['participantes-fase', faseId] })}
        />
      )}

      {showColorirPopup && (
        <PopupColorirPos
          faseId={faseId || ''}
          onClose={() => setShowColorirPopup(false)}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['participantes-fase', faseId] })}
        />
      )}

      {showSorteioPopup && (ehGrupos ? (
        <PopupConfigurarGrupos
          faseId={faseId || ''}
          onClose={() => setShowSorteioPopup(false)}
          onSuccess={() => {
            setGruposVersao((v) => v + 1);
            queryClient.invalidateQueries({ queryKey: ['participantes-fase', faseId] });
            queryClient.invalidateQueries({ queryKey: ['fase-detalhe', faseId] });
          }}
        />
      ) : (
        <PopupSorteio
          faseId={faseId || ''}
          onClose={() => setShowSorteioPopup(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['participantes-fase', faseId] });
            queryClient.invalidateQueries({ queryKey: ['fase-detalhe', faseId] });
          }}
        />
      ))}

      {showCopaRealPopup && (
      <PopupCopaReal
        faseId={faseId || ''}
        onClose={() => setShowCopaRealPopup(false)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['participantes-fase', faseId] });
          queryClient.invalidateQueries({ queryKey: ['fase-detalhe', faseId] });
        }}
      />
    )}

      {showCopaLigaPopup && (
        <PopupCopaLiga
          onClose={() => setShowCopaLigaPopup(false)}
          onSubmit={() => {
            queryClient.invalidateQueries({ queryKey: ['participantes-fase', faseId] });
            queryClient.invalidateQueries({ queryKey: ['fase-detalhe', faseId] });
          }}
        />
      )}

      {punicaoTarget && (
        <PopupPunicao
          target={punicaoTarget}
          onClose={() => setPunicaoTarget(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['participantes-fase', faseId] });
          }}
        />
      )}

      {showCriarEquipePopup && (
        <PopupCriarEquipe
          torneioId={torneioId || ''}
          onClose={() => setShowCriarEquipePopup(false)}
          onSuccess={aposAlterarEquipes}
        />
      )}

      {showMembroEquipePopup && (
        <PopupAdicionarMembroEquipe
          faseId={faseId || ''}
          equipes={equipes}
          candidatos={candidatosSemEquipe}
          onClose={() => setShowMembroEquipePopup(false)}
          onSuccess={aposAlterarEquipes}
        />
      )}

      {showCapitaoPopup && (
        <PopupDefinirCapitao
          equipes={equipes}
          membrosPorEquipe={membrosPorEquipe}
          onClose={() => setShowCapitaoPopup(false)}
          onSuccess={aposAlterarEquipes}
        />
      )}

      {showFinalizarLigaPopup && (
        <PopupFinalizarLiga
          faseId={faseId || ''}
          edicaoPadrao={fase?.torneioNome || ''}
          lider={liderLiga}
          onClose={() => setShowFinalizarLigaPopup(false)}
          onSuccess={aposFinalizarLiga}
        />
      )}
    </DashboardLayout>
  );
}