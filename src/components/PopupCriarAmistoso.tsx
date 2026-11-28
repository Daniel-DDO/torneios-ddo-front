import React, { useEffect, useRef, useState } from 'react';
import {
  buscarClubesParaAmistoso,
  buscarJogadoresParaAmistoso,
  criarAmistoso,
  extrairMensagemErro,
  VALOR_PARTICIPACAO_AMISTOSO,
} from '../services/amistosoService';
import type { OpcaoSeletor } from '../services/amistosoService';
import './PopupAmistoso.css';

interface PopupCriarAmistosoProps {
  onClose: () => void;
  onSuccess: () => void;
}

interface SeletorEntidadeProps {
  rotulo: string;
  placeholder: string;
  selecionado: OpcaoSeletor | null;
  onSelecionar: (opcao: OpcaoSeletor) => void;
  onLimpar: () => void;
  buscar: (termo: string) => Promise<OpcaoSeletor[]>;
  minimoCaracteres?: number;
  desabilitado?: boolean;
}

function SeletorEntidade({
  rotulo,
  placeholder,
  selecionado,
  onSelecionar,
  onLimpar,
  buscar,
  minimoCaracteres = 3,
  desabilitado = false,
}: SeletorEntidadeProps) {
  const [termo, setTermo] = useState('');
  const [sugestoes, setSugestoes] = useState<OpcaoSeletor[]>([]);
  const [buscando, setBuscando] = useState(false);

  // evita refazer a busca a cada render só porque a função "buscar" mudou de identidade
  const buscarRef = useRef(buscar);
  buscarRef.current = buscar;

  useEffect(() => {
    if (termo.trim().length < minimoCaracteres) {
      setSugestoes([]);
      setBuscando(false);
      return;
    }

    let cancelado = false;
    const timer = setTimeout(async () => {
      setBuscando(true);
      try {
        const resultado = await buscarRef.current(termo.trim());
        if (!cancelado) setSugestoes(resultado);
      } catch (err) {
        console.error(err);
        if (!cancelado) setSugestoes([]);
      } finally {
        if (!cancelado) setBuscando(false);
      }
    }, 300);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [termo, minimoCaracteres]);

  const escolher = (opcao: OpcaoSeletor) => {
    onSelecionar(opcao);
    setTermo('');
    setSugestoes([]);
  };

  return (
    <div className="pam-field">
      <label className="pam-label">{rotulo}</label>

      {selecionado ? (
        <div className="pam-selected-card">
          <div className="pam-selected-info">
            {selecionado.imagem ? (
              <img src={selecionado.imagem} alt="" className="pam-avatar" />
            ) : (
              <div className="pam-avatar pam-avatar-placeholder">{selecionado.titulo.charAt(0)}</div>
            )}
            <div className="pam-selected-text">
              <span className="pam-selected-name">{selecionado.titulo}</span>
              {selecionado.subtitulo && <span className="pam-selected-sub">{selecionado.subtitulo}</span>}
            </div>
          </div>
          <button type="button" className="pam-btn-change" onClick={onLimpar}>
            Alterar
          </button>
        </div>
      ) : (
        <div className="pam-input-wrapper">
          <input
            type="text"
            className="pam-input"
            placeholder={placeholder}
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            disabled={desabilitado}
          />
          {buscando && <div className="pam-spinner-small"></div>}

          {sugestoes.length > 0 && (
            <ul className="pam-suggestions pam-scrollbar">
              {sugestoes.map((opcao) => (
                <li key={opcao.id} onClick={() => escolher(opcao)}>
                  {opcao.imagem ? (
                    <img src={opcao.imagem} alt="" className="pam-avatar pam-avatar-small" />
                  ) : (
                    <div className="pam-avatar pam-avatar-small pam-avatar-placeholder">{opcao.titulo.charAt(0)}</div>
                  )}
                  <div className="pam-suggestion-text">
                    <span className="pam-suggestion-name">{opcao.titulo}</span>
                    {opcao.subtitulo && <span className="pam-suggestion-sub">{opcao.subtitulo}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

const PopupCriarAmistoso: React.FC<PopupCriarAmistosoProps> = ({ onClose, onSuccess }) => {
  const [fadeout, setFadeout] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [jogadorMandante, setJogadorMandante] = useState<OpcaoSeletor | null>(null);
  const [clubeMandante, setClubeMandante] = useState<OpcaoSeletor | null>(null);
  const [jogadorVisitante, setJogadorVisitante] = useState<OpcaoSeletor | null>(null);
  const [clubeVisitante, setClubeVisitante] = useState<OpcaoSeletor | null>(null);
  const [dataHora, setDataHora] = useState('');

  const handleClose = () => {
    setFadeout(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const selecionarJogadorMandante = (opcao: OpcaoSeletor) => {
    if (jogadorVisitante && jogadorVisitante.id === opcao.id) {
      setError('Um jogador não pode enfrentar a si mesmo.');
      return;
    }
    setError('');
    setJogadorMandante(opcao);
  };

  const selecionarJogadorVisitante = (opcao: OpcaoSeletor) => {
    if (jogadorMandante && jogadorMandante.id === opcao.id) {
      setError('Um jogador não pode enfrentar a si mesmo.');
      return;
    }
    setError('');
    setJogadorVisitante(opcao);
  };

  const formularioCompleto = !!(jogadorMandante && clubeMandante && jogadorVisitante && clubeVisitante);

  const handleSubmit = async () => {
    if (!jogadorMandante || !clubeMandante || !jogadorVisitante || !clubeVisitante) {
      setError('Escolha o jogador e o clube de cada lado.');
      return;
    }
    if (jogadorMandante.id === jogadorVisitante.id) {
      setError('Um jogador não pode enfrentar a si mesmo.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await criarAmistoso({
        jogadorMandanteId: jogadorMandante.id,
        clubeMandanteId: clubeMandante.id,
        jogadorVisitanteId: jogadorVisitante.id,
        clubeVisitanteId: clubeVisitante.id,
        dataHora: dataHora ? dataHora : null,
      });

      setFadeout(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 300);
    } catch (err: any) {
      setError(extrairMensagemErro(err, 'Erro ao criar o amistoso.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`pam-overlay ${fadeout ? 'pam-fade-out' : ''}`}>
      <div className="pam-content">
        <button className="pam-close-btn" onClick={handleClose} type="button">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>

        <div className="pam-header">
          <div className="pam-icon-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="32" height="32">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 2a15 15 0 0 1 0 20" />
              <path d="M12 2a15 15 0 0 0 0 20" />
              <path d="M2 12h20" />
            </svg>
          </div>
          <h2 className="pam-title">Novo Amistoso</h2>
        </div>

        <div className="pam-body pam-scrollbar">
          <div className="pam-section">
            <div className="pam-section-title">Mandante</div>
            <SeletorEntidade
              rotulo="Jogador"
              placeholder="Buscar jogador..."
              selecionado={jogadorMandante}
              onSelecionar={selecionarJogadorMandante}
              onLimpar={() => setJogadorMandante(null)}
              buscar={buscarJogadoresParaAmistoso}
            />
            <SeletorEntidade
              rotulo="Clube"
              placeholder="Buscar clube..."
              selecionado={clubeMandante}
              onSelecionar={setClubeMandante}
              onLimpar={() => setClubeMandante(null)}
              buscar={buscarClubesParaAmistoso}
              minimoCaracteres={2}
            />
          </div>

          <div className="pam-versus">VS</div>

          <div className="pam-section">
            <div className="pam-section-title">Visitante</div>
            <SeletorEntidade
              rotulo="Jogador"
              placeholder="Buscar jogador..."
              selecionado={jogadorVisitante}
              onSelecionar={selecionarJogadorVisitante}
              onLimpar={() => setJogadorVisitante(null)}
              buscar={buscarJogadoresParaAmistoso}
            />
            <SeletorEntidade
              rotulo="Clube"
              placeholder="Buscar clube..."
              selecionado={clubeVisitante}
              onSelecionar={setClubeVisitante}
              onLimpar={() => setClubeVisitante(null)}
              buscar={buscarClubesParaAmistoso}
              minimoCaracteres={2}
            />
          </div>

          <div className="pam-field">
            <label className="pam-label">Data e hora (opcional)</label>
            <input
              type="datetime-local"
              className="pam-input"
              value={dataHora}
              onChange={(e) => setDataHora(e.target.value)}
            />
          </div>

          <div className="pam-info">
            O resultado pode ser registrado depois. Ao registrar, cada jogador recebe D${' '}
            {VALOR_PARTICIPACAO_AMISTOSO.toLocaleString('pt-BR')} (em W.O., só o vencedor). O amistoso não altera
            coeficiente, rank nem as estatísticas oficiais e não pode ser excluído depois de criado.
          </div>

          {error && <div className="pam-error-msg">{error}</div>}
        </div>

        <div className="pam-footer">
          <button
            type="button"
            className="pam-btn"
            onClick={handleSubmit}
            disabled={loading || !formularioCompleto}
          >
            {loading ? <div className="pam-spinner"></div> : 'Criar Amistoso'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PopupCriarAmistoso;