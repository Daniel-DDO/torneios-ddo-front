import { useNavigate } from 'react-router-dom';
import { Calendar, ChevronLeft, ChevronRight, ExternalLink, Pencil, Coins } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import type { Amistoso, AmistosoLado } from '../services/amistosoService';
import '../styles/Amistosos.css';

interface CardAmistosoProps {
  amistoso: Amistoso;
  // quando informado, o card mostra o resultado do ponto de vista desse jogador
  jogadorFocoId?: string;
  // quando informado, mostra o botão de registrar/corrigir resultado
  onRegistrar?: (amistoso: Amistoso) => void;
}

const formatarDataHora = (valor: string | null): string => {
  if (!valor) return 'Data a combinar';
  const data = new Date(valor);
  if (isNaN(data.getTime())) return 'Data a combinar';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(data);
};

const formatarMoeda = (valor: number): string => `D$ ${valor.toLocaleString('pt-BR')}`;

interface LadoProps {
  lado: AmistosoLado;
  realizada: boolean;
  amarelos: number;
  vermelhos: number;
  destaque: boolean;
}

function LadoAmistoso({ lado, realizada, amarelos, vermelhos, destaque }: LadoProps) {
  const navigate = useNavigate();
  const { getAvatarUrl } = useAppContext();
  const avatarUrl = getAvatarUrl(lado.jogadorImagem ?? undefined);

  return (
    <div className={`am-lado ${destaque ? 'am-lado-destaque' : ''}`}>
      {lado.clubeImagem ? (
        <img src={lado.clubeImagem} alt={lado.clubeNome} className="am-lado-escudo" />
      ) : (
        <div className="am-lado-escudo am-lado-escudo-placeholder">{(lado.clubeSigla || lado.clubeNome || '?').charAt(0)}</div>
      )}

      <div className="am-lado-clube" title={lado.clubeNome}>
        {lado.clubeNome}
      </div>

      <button
        type="button"
        className="am-lado-jogador"
        onClick={(e) => {
          e.stopPropagation();
          navigate(`/jogador/${lado.jogadorId}`);
        }}
        title={lado.jogadorNome}
      >
        {avatarUrl ? (
          <img src={avatarUrl} alt={lado.jogadorNome} className="am-lado-avatar" />
        ) : (
          <span className="am-lado-avatar am-lado-avatar-placeholder">{lado.jogadorNome.charAt(0)}</span>
        )}
        <span className="am-lado-jogador-nome">{lado.jogadorNome}</span>
      </button>

      {realizada && (amarelos > 0 || vermelhos > 0) && (
        <div className="am-lado-cartoes">
          {amarelos > 0 && <span className="am-cartao am-cartao-amarelo">{amarelos}</span>}
          {vermelhos > 0 && <span className="am-cartao am-cartao-vermelho">{vermelhos}</span>}
        </div>
      )}
    </div>
  );
}

export function CardAmistoso({ amistoso, jogadorFocoId, onRegistrar }: CardAmistosoProps) {
  const { mandante, visitante } = amistoso;

  const statusLabel = !amistoso.realizada ? 'Agendado' : amistoso.wo ? 'W.O.' : 'Realizado';
  const statusClasse = !amistoso.realizada
    ? 'am-badge-agendado'
    : amistoso.wo
    ? 'am-badge-wo'
    : 'am-badge-realizado';

  const focoEhMandante = jogadorFocoId ? mandante.jogadorId === jogadorFocoId : false;
  const focoEhVisitante = jogadorFocoId ? visitante.jogadorId === jogadorFocoId : false;
  const temFoco = focoEhMandante || focoEhVisitante;

  let resultadoFoco: 'V' | 'E' | 'D' | null = null;
  let receitaFoco = 0;

  if (temFoco && amistoso.realizada && amistoso.golsMandante !== null && amistoso.golsVisitante !== null) {
    const golsPro = focoEhMandante ? amistoso.golsMandante : amistoso.golsVisitante;
    const golsContra = focoEhMandante ? amistoso.golsVisitante : amistoso.golsMandante;
    resultadoFoco = golsPro > golsContra ? 'V' : golsPro < golsContra ? 'D' : 'E';
    receitaFoco = focoEhMandante ? amistoso.receitaMandante : amistoso.receitaVisitante;
  }

  const resultadoLabel = resultadoFoco === 'V' ? 'Vitória' : resultadoFoco === 'D' ? 'Derrota' : 'Empate';
  const resultadoClasse =
    resultadoFoco === 'V' ? 'am-resultado-v' : resultadoFoco === 'D' ? 'am-resultado-d' : 'am-resultado-e';

  const totalPago = (amistoso.receitaMandante || 0) + (amistoso.receitaVisitante || 0);

  return (
    <div className="am-card">
      <div className="am-card-header">
        <span className={`am-badge ${statusClasse}`}>{statusLabel}</span>
        <span className="am-card-data">
          <Calendar size={14} /> {formatarDataHora(amistoso.dataHora)}
        </span>
      </div>

      <div className="am-card-body">
        <LadoAmistoso
          lado={mandante}
          realizada={amistoso.realizada}
          amarelos={amistoso.cartoesAmarelosMandante}
          vermelhos={amistoso.cartoesVermelhosMandante}
          destaque={focoEhMandante}
        />

        <div className="am-card-placar">
          {amistoso.realizada ? (
            <div className="am-placar-numeros">
              <span>{amistoso.golsMandante ?? 0}</span>
              <span className="am-placar-x">x</span>
              <span>{amistoso.golsVisitante ?? 0}</span>
            </div>
          ) : (
            <span className="am-vs">VS</span>
          )}
          {amistoso.realizada && amistoso.wo && <span className="am-wo-tag">W.O.</span>}
        </div>

        <LadoAmistoso
          lado={visitante}
          realizada={amistoso.realizada}
          amarelos={amistoso.cartoesAmarelosVisitante}
          vermelhos={amistoso.cartoesVermelhosVisitante}
          destaque={focoEhVisitante}
        />
      </div>

      {(resultadoFoco || amistoso.linkPartida || onRegistrar || (amistoso.realizada && totalPago > 0)) && (
        <div className="am-card-footer">
          <div className="am-card-footer-info">
            {resultadoFoco && <span className={`am-resultado ${resultadoClasse}`}>{resultadoLabel}</span>}

            {temFoco && amistoso.realizada && receitaFoco > 0 && (
              <span className="am-receita">
                <Coins size={14} /> +{formatarMoeda(receitaFoco)}
              </span>
            )}

            {!temFoco && amistoso.realizada && totalPago > 0 && (
              <span className="am-receita">
                <Coins size={14} /> {formatarMoeda(totalPago)} pagos
              </span>
            )}

            {amistoso.linkPartida && (
              <a
                href={amistoso.linkPartida}
                target="_blank"
                rel="noopener noreferrer"
                className="am-link-partida"
                onClick={(e) => e.stopPropagation()}
              >
                <ExternalLink size={14} /> Ver partida
              </a>
            )}
          </div>

          {onRegistrar && (
            <button type="button" className="am-btn am-btn-ghost" onClick={() => onRegistrar(amistoso)}>
              <Pencil size={14} /> {amistoso.realizada ? 'Corrigir resultado' : 'Registrar resultado'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface PaginacaoAmistososProps {
  paginaAtual: number;
  totalPaginas: number;
  onMudarPagina: (pagina: number) => void;
  desabilitado?: boolean;
}

export function PaginacaoAmistosos({
  paginaAtual,
  totalPaginas,
  onMudarPagina,
  desabilitado = false,
}: PaginacaoAmistososProps) {
  if (totalPaginas <= 1) return null;

  return (
    <div className="am-pagination">
      <button
        type="button"
        className="am-btn am-btn-ghost"
        onClick={() => onMudarPagina(paginaAtual - 1)}
        disabled={desabilitado || paginaAtual <= 0}
      >
        <ChevronLeft size={16} /> Anterior
      </button>

      <span className="am-pagination-info">
        Página {paginaAtual + 1} de {totalPaginas}
      </span>

      <button
        type="button"
        className="am-btn am-btn-ghost"
        onClick={() => onMudarPagina(paginaAtual + 1)}
        disabled={desabilitado || paginaAtual >= totalPaginas - 1}
      >
        Próxima <ChevronRight size={16} />
      </button>
    </div>
  );
}