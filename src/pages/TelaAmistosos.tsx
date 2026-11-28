import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Gamepad2, Info } from 'lucide-react';
import '../styles/TorneiosPage.css';
import '../styles/Amistosos.css';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useAppContext } from '../context/AppContext';
import { CardAmistoso, PaginacaoAmistosos } from '../components/CardAmistoso';
import {
  buscarAmistososDoJogador,
  buscarEstatisticasAmistoso,
} from '../services/amistosoService';

type Aba = 'jogados' | 'agendados';

const TAMANHO_PAGINA = 10;

export function TelaAmistosos() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { currentUser } = useAppContext();

  const [aba, setAba] = useState<Aba>('agendados');
  const [pagina, setPagina] = useState(0);

  const jogadorId = id ?? '';
  const ehProprio = !!currentUser && currentUser.id === jogadorId;

  useEffect(() => {
    setPagina(0);
  }, [aba, jogadorId]);

  const { data: estatisticas, isLoading: carregandoEstatisticas } = useQuery({
    queryKey: ['amistosos-estatisticas', jogadorId],
    queryFn: () => buscarEstatisticasAmistoso(jogadorId),
    enabled: !!jogadorId,
    staleTime: 1000 * 30,
  });

  const { data: lista, isLoading: carregandoLista, isError } = useQuery({
    queryKey: ['amistosos-jogador', jogadorId, aba, pagina],
    queryFn: () => buscarAmistososDoJogador(jogadorId, aba === 'jogados', pagina, TAMANHO_PAGINA),
    enabled: !!jogadorId,
    staleTime: 1000 * 30,
  });

  const nomeDoJogador = useMemo(() => {
    const primeiro = lista?.itens?.[0];
    if (!primeiro) return null;
    if (primeiro.mandante.jogadorId === jogadorId) return primeiro.mandante.jogadorNome;
    if (primeiro.visitante.jogadorId === jogadorId) return primeiro.visitante.jogadorNome;
    return null;
  }, [lista, jogadorId]);

  const titulo = ehProprio ? 'Meus Amistosos' : nomeDoJogador ? `Amistosos de ${nomeDoJogador}` : 'Amistosos';

  const cartoesEstatistica = [
    { rotulo: 'Jogos', valor: estatisticas?.jogos ?? 0 },
    { rotulo: 'Vitórias', valor: estatisticas?.vitorias ?? 0 },
    { rotulo: 'Empates', valor: estatisticas?.empates ?? 0 },
    { rotulo: 'Derrotas', valor: estatisticas?.derrotas ?? 0 },
    { rotulo: 'Gols marcados', valor: estatisticas?.golsMarcados ?? 0 },
    { rotulo: 'Gols sofridos', valor: estatisticas?.golsSofridos ?? 0 },
    { rotulo: 'Cartões amarelos', valor: estatisticas?.cartoesAmarelos ?? 0 },
    { rotulo: 'Cartões vermelhos', valor: estatisticas?.cartoesVermelhos ?? 0 },
  ];

  return (
    <DashboardLayout esconderBusca>
      <div className="am-page">
        <div className="am-page-header">
          <div>
            <button type="button" className="am-btn-voltar" onClick={() => navigate(-1)}>
              <ArrowLeft size={16} /> Voltar
            </button>
            <h2 className="am-title">
              <Gamepad2 size={28} className="am-title-icon" /> {titulo}
            </h2>
            <p className="am-subtitle">Amistosos jogados e agendados.</p>
          </div>
        </div>

        <div className="am-note">
          <Info size={16} />
          <span>
            Os números abaixo são só de amistosos. Eles não entram nas estatísticas oficiais, no coeficiente nem no
            ranking.
          </span>
        </div>

        <div className="stats-grid am-stats-grid" style={{ opacity: carregandoEstatisticas ? 0.6 : 1 }}>
          {cartoesEstatistica.map((c) => (
            <div key={c.rotulo} className="stat-card-detail">
              <div className="value">{c.valor}</div>
              <div className="label">{c.rotulo}</div>
            </div>
          ))}
        </div>

        <div className="am-tabs">
          <button
            type="button"
            className={`am-tab ${aba === 'agendados' ? 'active' : ''}`}
            onClick={() => setAba('agendados')}
          >
            Agendados
          </button>
          <button
            type="button"
            className={`am-tab ${aba === 'jogados' ? 'active' : ''}`}
            onClick={() => setAba('jogados')}
          >
            Jogados
          </button>
        </div>

        {carregandoLista ? (
          <div className="am-loading">
            <div className="am-spinner"></div>
          </div>
        ) : isError ? (
          <div className="am-empty">Não foi possível carregar os amistosos. Tente novamente em instantes.</div>
        ) : lista && lista.itens.length > 0 ? (
          <>
            <div className="am-list">
              {lista.itens.map((amistoso) => (
                <CardAmistoso key={amistoso.id} amistoso={amistoso} jogadorFocoId={jogadorId} />
              ))}
            </div>

            <PaginacaoAmistosos
              paginaAtual={lista.paginaAtual}
              totalPaginas={lista.totalPaginas}
              onMudarPagina={setPagina}
            />
          </>
        ) : (
          <div className="am-empty">
            {aba === 'agendados' ? 'Nenhum amistoso agendado no momento.' : 'Nenhum amistoso jogado ainda.'}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}