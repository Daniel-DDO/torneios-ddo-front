import React, { useEffect, useMemo, useState } from 'react';
import { API } from '../services/api';
import { CheckCircle2, X, AlertCircle, Shuffle, Hand, Users, Layers } from 'lucide-react';
import './PopupSorteio.css';
import './FaseGrupos.css';

interface Participante {
  participacaoId: string;
  nomeJogador: string;
  nomeClube: string;
}

interface Props {
  faseId: string;
  onClose: () => void;
  onSuccess: () => void;
}

type Modo = 'SORTEIO' | 'MANUAL';

const MIN = 3;
const MAX = 4;
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const PopupConfigurarGrupos: React.FC<Props> = ({ faseId, onClose, onSuccess }) => {
  const [fadeout, setFadeout] = useState(false);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [nomeFase, setNomeFase] = useState('');
  const [temJogoVolta, setTemJogoVolta] = useState(false);
  const [participantes, setParticipantes] = useState<Participante[]>([]);

  const [modo, setModo] = useState<Modo>('SORTEIO');
  const [quantidadeGrupos, setQuantidadeGrupos] = useState<number>(0);
  const [atribuicoes, setAtribuicoes] = useState<Record<string, string>>({});

  useEffect(() => {
    carregar();
  }, [faseId]);

  const carregar = async () => {
    try {
      setLoading(true);
      setError('');

      const respFase = await API.get(`/fase-torneio/${faseId}`);
      setNomeFase(respFase.data.nome ?? '');
      setTemJogoVolta(!!respFase.data.temJogoVolta);

      // Mesmo endpoint que a TelaFase usa para listar os participantes (campo id = participacaoId)
      const respTabela = await API.get(`/participacao-fase/fase/${faseId}`);
      const lista: Participante[] = (respTabela.data as any[])
        .filter((l) => !!l.id)
        .map((l) => ({
        participacaoId: l.id as string,
        nomeJogador: l.nomeJogador,
        nomeClube: l.nomeClube,
      }));
      setParticipantes(lista);
      setQuantidadeGrupos(Math.max(1, Math.ceil(lista.length / MAX)));
    } catch (e) {
      console.error(e);
      setError('Erro ao carregar os participantes da fase.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFadeout(true);
    setTimeout(onClose, 300);
  };

  const n = participantes.length;

  // quantidades de grupos que respeitam 3 a 4 jogadores por grupo
  const opcoesQuantidade = useMemo(() => {
    const ops: number[] = [];
    for (let q = 1; q <= n; q++) {
      const base = Math.floor(n / q);
      const maior = Math.ceil(n / q);
      if (base >= MIN && maior <= MAX) ops.push(q);
    }
    return ops;
  }, [n]);

  const tamanhosPrevistos = useMemo(() => {
    if (!quantidadeGrupos) return [] as number[];
    const base = Math.floor(n / quantidadeGrupos);
    const resto = n % quantidadeGrupos;
    return Array.from({ length: quantidadeGrupos }, (_, i) => base + (i < resto ? 1 : 0));
  }, [n, quantidadeGrupos]);

  // ---------- modo manual ----------

  const letrasDisponiveis = LETRAS.slice(0, Math.max(quantidadeGrupos, 1));

  const contagem = useMemo(() => {
    const c: Record<string, number> = {};
    letrasDisponiveis.forEach((l) => (c[l] = 0));
    Object.values(atribuicoes).forEach((l) => {
      if (l) c[l] = (c[l] ?? 0) + 1;
    });
    return c;
  }, [atribuicoes, letrasDisponiveis]);

  const semGrupo = participantes.filter((p) => !atribuicoes[p.participacaoId]).length;

  const preencherAleatorio = () => {
    const emb = [...participantes];
    for (let i = emb.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [emb[i], emb[j]] = [emb[j], emb[i]];
    }
    const novo: Record<string, string> = {};
    emb.forEach((p, idx) => {
      novo[p.participacaoId] = letrasDisponiveis[idx % letrasDisponiveis.length];
    });
    setAtribuicoes(novo);
  };

  const mensagemValidacao = (): string | null => {
    if (modo === 'SORTEIO') {
      if (!opcoesQuantidade.includes(quantidadeGrupos)) {
        return `Com ${n} participantes não é possível formar ${quantidadeGrupos} grupo(s) de ${MIN} a ${MAX}.`;
      }
      return null;
    }
    if (semGrupo > 0) return `Ainda há ${semGrupo} participante(s) sem grupo.`;
    const invalido = letrasDisponiveis.find((l) => contagem[l] < MIN || contagem[l] > MAX);
    if (invalido) {
      return `O grupo ${invalido} tem ${contagem[invalido]} jogador(es). Cada grupo deve ter de ${MIN} a ${MAX}.`;
    }
    return null;
  };

  const msg = mensagemValidacao();

  const handleConfirmar = async () => {
    if (msg) return;
    setSalvando(true);
    setError('');
    try {
      await API.post(`/fase-torneio/${faseId}/grupos/configurar`, {
        modo,
        quantidadeGrupos: modo === 'SORTEIO' ? quantidadeGrupos : null,
        atribuicoes: modo === 'MANUAL' ? atribuicoes : null,
      });
      // gera as partidas (o back lê os grupos já gravados e respeita ida/volta da fase)
      await API.post(`/fase-torneio/${faseId}/gerar`, {});

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        handleClose();
      }, 1800);
    } catch (err: any) {
      const m = err.response?.data?.error || err.response?.data || 'Erro ao configurar os grupos.';
      setError(typeof m === 'string' ? m : JSON.stringify(m));
    } finally {
      setSalvando(false);
    }
  };

  const jogosPorGrupo = (tam: number) => {
    const turno = (tam * (tam - 1)) / 2;
    return temJogoVolta ? turno * 2 : turno;
  };

  return (
    <div className={`popup-overlay ${fadeout ? 'fade-out' : ''}`}>
      <div className="popup-content sorteio-popup-large">
        <button className="popup-close-btn" onClick={handleClose}>
          <X size={20} />
        </button>

        <div className="popup-header-fixed">
          <div className={`icon-badge-wrapper ${success ? 'success-badge-bg' : 'season-badge'}`}>
            {success ? <CheckCircle2 size={32} /> : <Layers size={32} />}
          </div>
          <h2 className="popup-title">{success ? 'Sucesso!' : nomeFase || 'Fase de grupos'}</h2>
          <p className="popup-subtitle">
            {success
              ? 'Grupos e partidas gerados.'
              : `Grupos de ${MIN} a ${MAX} jogadores · ${temJogoVolta ? 'ida e volta' : 'jogo único'}`}
          </p>
        </div>

        <div className="popup-body-scroll custom-scrollbar">
          {loading && (
            <div className="sorteio-status-container">
              <div className="popup-spinner-blue" />
              <span>Carregando participantes...</span>
            </div>
          )}

          {error && !loading && (
            <div className="temporada-error-msg">
              <AlertCircle size={16} style={{ display: 'inline', marginBottom: -3, marginRight: 5 }} />
              {error}
            </div>
          )}

          {!loading && !success && (
            <>
              <div className="grupos-modo-switch">
                <button
                  type="button"
                  className={`grupos-modo-btn ${modo === 'SORTEIO' ? 'ativo' : ''}`}
                  onClick={() => setModo('SORTEIO')}
                  disabled={salvando}
                >
                  <Shuffle size={16} /> Sorteio
                </button>
                <button
                  type="button"
                  className={`grupos-modo-btn ${modo === 'MANUAL' ? 'ativo' : ''}`}
                  onClick={() => setModo('MANUAL')}
                  disabled={salvando}
                >
                  <Hand size={16} /> Manual
                </button>
              </div>

              <div className="grupos-qtd-row">
                <label htmlFor="qtd-grupos">Quantidade de grupos</label>
                <select
                  id="qtd-grupos"
                  value={quantidadeGrupos}
                  onChange={(e) => setQuantidadeGrupos(Number(e.target.value))}
                  disabled={salvando}
                >
                  {opcoesQuantidade.length === 0 && <option value={0}>Indisponível</option>}
                  {opcoesQuantidade.map((q) => (
                    <option key={q} value={q}>
                      {q}
                    </option>
                  ))}
                </select>
              </div>

              {opcoesQuantidade.length === 0 && (
                <div className="potes-validacao">
                  Com {n} participantes não é possível formar grupos de {MIN} a {MAX} jogadores.
                </div>
              )}

              {modo === 'SORTEIO' && tamanhosPrevistos.length > 0 && opcoesQuantidade.includes(quantidadeGrupos) && (
                <div className="grupos-previa">
                  {tamanhosPrevistos.map((t, i) => (
                    <div key={i} className="grupos-previa-card">
                      <strong>Grupo {LETRAS[i]}</strong>
                      <span>
                        {t} jogadores · {jogosPorGrupo(t)} jogos
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {modo === 'MANUAL' && (
                <>
                  <div className="potes-toolbar">
                    <button type="button" className="potes-tool-btn" onClick={preencherAleatorio} disabled={salvando}>
                      <Shuffle size={14} /> Preencher aleatório
                    </button>
                    <button type="button" className="potes-tool-btn" onClick={() => setAtribuicoes({})} disabled={salvando}>
                      Limpar
                    </button>
                  </div>

                  <div className="potes-counter">
                    {letrasDisponiveis.map((l) => (
                      <span
                        key={l}
                        className={contagem[l] >= MIN && contagem[l] <= MAX ? 'grupo-count-ok' : 'grupo-count-erro'}
                      >
                        Grupo {l}: {contagem[l]}
                      </span>
                    ))}
                    {semGrupo > 0 && <span className="potes-counter-none">Sem grupo: {semGrupo}</span>}
                  </div>

                  <ul className="classificados-list">
                    {participantes.map((p) => (
                      <li key={p.participacaoId} className="classificado-item pote-item">
                        <div className="classificado-placeholder">
                          <Users size={14} />
                        </div>
                        <div className="classificado-info pote-item-info">
                          <span className="c-nome">{p.nomeJogador}</span>
                          <span className="c-clube">{p.nomeClube}</span>
                        </div>
                        <div className="pote-item-actions">
                          {letrasDisponiveis.map((l) => (
                            <button
                              key={l}
                              type="button"
                              className={`pote-btn ${atribuicoes[p.participacaoId] === l ? 'ativo-a' : ''}`}
                              onClick={() =>
                                setAtribuicoes((prev) => ({
                                  ...prev,
                                  [p.participacaoId]: prev[p.participacaoId] === l ? '' : l,
                                }))
                              }
                              disabled={salvando}
                              title={`Grupo ${l}`}
                            >
                              {l}
                            </button>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {msg && modo === 'MANUAL' && (
                <div className="potes-validacao">
                  <AlertCircle size={14} style={{ display: 'inline', marginBottom: -2, marginRight: 5 }} />
                  {msg}
                </div>
              )}
            </>
          )}

          {salvando && (
            <div className="sorteio-status-container overlay-loading">
              <div className="popup-spinner-blue" />
              <span>Gerando grupos e partidas...</span>
            </div>
          )}
        </div>

        <div className="popup-footer-fixed">
          {!success && !loading && !salvando && (
            <button type="button" className="submit-season-btn" onClick={handleConfirmar} disabled={!!msg}>
              {modo === 'SORTEIO' ? 'Sortear grupos e gerar jogos' : 'Confirmar grupos e gerar jogos'}
            </button>
          )}
          {success && (
            <button type="button" className="submit-season-btn success-btn" onClick={handleClose}>
              Concluído
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PopupConfigurarGrupos;
