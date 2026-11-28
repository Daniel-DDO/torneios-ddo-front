import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Gamepad2, Info, Plus } from 'lucide-react';
import '../styles/TorneiosPage.css';
import '../styles/Amistosos.css';
import LoadingSpinner from '../components/LoadingSpinner';
import PopupCriarAmistoso from '../components/PopupCriarAmistoso';
import PopupRegistrarAmistoso from '../components/PopupRegistrarAmistoso';
import { CardAmistoso, PaginacaoAmistosos } from '../components/CardAmistoso';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { useAppContext } from '../context/AppContext';
import { listarAmistosos, VALOR_PARTICIPACAO_AMISTOSO } from '../services/amistosoService';
import type { Amistoso } from '../services/amistosoService';

type Aba = 'agendados' | 'realizados' | 'todos';

const TAMANHO_PAGINA = 10;

const realizadaDaAba = (aba: Aba): boolean | null => {
  if (aba === 'agendados') return false;
  if (aba === 'realizados') return true;
  return null;
};

export function TelaAmistososAdmin() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentUser, isAdmin } = useAppContext();

  const [aba, setAba] = useState<Aba>('agendados');
  const [pagina, setPagina] = useState(0);
  const [showCriarPopup, setShowCriarPopup] = useState(false);
  const [amistosoParaRegistrar, setAmistosoParaRegistrar] = useState<Amistoso | null>(null);

  // Criar: só DIRETOR e PROPRIETARIO. Registrar/corrigir resultado: qualquer cargo administrativo.
  const podeCriar = !!currentUser && ['DIRETOR', 'PROPRIETARIO'].includes(currentUser.cargo);

  useEffect(() => {
    setPagina(0);
  }, [aba]);

  const { data: lista, isLoading, isError } = useQuery({
    queryKey: ['amistosos-admin', aba, pagina],
    queryFn: () => listarAmistosos(realizadaDaAba(aba), pagina, TAMANHO_PAGINA),
    enabled: isAdmin,
    staleTime: 1000 * 15,
  });

  const atualizarListas = () => {
    queryClient.invalidateQueries({ queryKey: ['amistosos-admin'] });
    queryClient.invalidateQueries({ queryKey: ['amistosos-jogador'] });
    queryClient.invalidateQueries({ queryKey: ['amistosos-estatisticas'] });
  };

  if (!isAdmin) {
    return <LoadingSpinner isLoading={true} />;
  }

  return (
    <DashboardLayout esconderBusca>
      <div className="am-page">
        <div className="am-page-header">
          <div>
            <button type="button" className="am-btn-voltar" onClick={() => navigate('/admin')}>
              <ArrowLeft size={16} /> Painel administrativo
            </button>
            <h2 className="am-title">
              <Gamepad2 size={28} className="am-title-icon" /> Amistosos
            </h2>
            <p className="am-subtitle">
              {podeCriar
                ? 'Crie amistosos, registre e corrija resultados.'
                : 'Registre e corrija os resultados dos amistosos.'}
            </p>
          </div>

          {podeCriar && (
            <div className="am-header-actions">
              <button type="button" className="am-btn am-btn-primary" onClick={() => setShowCriarPopup(true)}>
                <Plus size={18} /> Novo amistoso
              </button>
            </div>
          )}
        </div>

        <div className="am-note">
          <Info size={16} />
          <span>
            Ao registrar o resultado, cada jogador recebe D$ {VALOR_PARTICIPACAO_AMISTOSO.toLocaleString('pt-BR')} (em
            W.O., só o vencedor). Corrigir um resultado ajusta o saldo automaticamente, sem pagar em duplicidade.
            Amistosos não podem ser excluídos.
          </span>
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
            className={`am-tab ${aba === 'realizados' ? 'active' : ''}`}
            onClick={() => setAba('realizados')}
          >
            Realizados
          </button>
          <button
            type="button"
            className={`am-tab ${aba === 'todos' ? 'active' : ''}`}
            onClick={() => setAba('todos')}
          >
            Todos
          </button>
        </div>

        {isLoading ? (
          <div className="am-loading">
            <div className="am-spinner"></div>
          </div>
        ) : isError ? (
          <div className="am-empty">Não foi possível carregar os amistosos. Tente novamente em instantes.</div>
        ) : lista && lista.itens.length > 0 ? (
          <>
            <div className="am-list">
              {lista.itens.map((amistoso) => (
                <CardAmistoso key={amistoso.id} amistoso={amistoso} onRegistrar={setAmistosoParaRegistrar} />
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
            {aba === 'agendados'
              ? 'Nenhum amistoso agendado.'
              : aba === 'realizados'
              ? 'Nenhum amistoso realizado ainda.'
              : 'Nenhum amistoso cadastrado.'}
          </div>
        )}
      </div>

      {showCriarPopup && podeCriar && (
        <PopupCriarAmistoso
          onClose={() => setShowCriarPopup(false)}
          onSuccess={() => {
            atualizarListas();
          }}
        />
      )}

      {amistosoParaRegistrar && (
        <PopupRegistrarAmistoso
          amistoso={amistosoParaRegistrar}
          onClose={() => setAmistosoParaRegistrar(null)}
          onSuccess={() => {
            atualizarListas();
          }}
        />
      )}
    </DashboardLayout>
  );
}