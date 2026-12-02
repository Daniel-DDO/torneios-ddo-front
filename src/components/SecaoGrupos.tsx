import React, { useCallback, useEffect, useState } from 'react';
import { API } from '../services/api';
import { Settings2, Pencil, Undo2, Check, X } from 'lucide-react';
import type { FaseGrupos, PartidaGrupo } from '../types/faseGrupos';
import PopupConfigurarGrupos from './PopupConfigurarGrupos';
import './FaseGrupos.css';

interface Props {
  faseId: string;
  isAdmin?: boolean;
  /** true quando o botão "Sortear" da TelaFase já abre a configuração de grupos */
  esconderConfigurar?: boolean;
}

const SecaoGrupos: React.FC<Props> = ({ faseId, isAdmin = false, esconderConfigurar = false }) => {
  const [dados, setDados] = useState<FaseGrupos | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [popupConfig, setPopupConfig] = useState(false);
  const [editando, setEditando] = useState<PartidaGrupo | null>(null);

  const carregar = useCallback(async () => {
    try {
      setError('');
      const resp = await API.get<FaseGrupos>(`/fase-torneio/${faseId}/grupos`);
      setDados(resp.data);
    } catch (e: any) {
      const m = e.response?.data;
      setError(typeof m === 'string' ? m : 'Erro ao carregar a fase de grupos.');
    } finally {
      setLoading(false);
    }
  }, [faseId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const desfazer = async (p: PartidaGrupo) => {
    if (!window.confirm('Desfazer o resultado desta partida?')) return;
    try {
      await API.post(`/fase-torneio/${faseId}/grupos/partidas/${p.id}/desfazer`);
      carregar();
    } catch (e: any) {
      setError(typeof e.response?.data === 'string' ? e.response.data : 'Erro ao desfazer resultado.');
    }
  };

  if (loading) return <div className="grupos-loading">Carregando grupos...</div>;

  return (
    <div className="grupos-container">
      <div className="grupos-header">
        <h3>Fase de grupos</h3>
        {isAdmin && !esconderConfigurar && (
          <button type="button" className="grupos-config-btn" onClick={() => setPopupConfig(true)}>
            <Settings2 size={16} />
            {dados?.gruposConfigurados ? 'Refazer grupos' : 'Configurar grupos'}
          </button>
        )}
      </div>

      {error && <div className="temporada-error-msg">{error}</div>}

      {!dados?.gruposConfigurados && (
        <div className="grupos-vazio">
          Os grupos ainda não foram definidos.
          {isAdmin ? ' Use "Configurar grupos" para sortear ou escolher manualmente.' : ''}
        </div>
      )}

      <div className="grupos-grid">
        {dados?.grupos.map((g) => {
          const rodadas = Array.from(new Set(g.partidas.map((p) => p.rodada))).sort((a, b) => a - b);
          return (
            <section key={g.nome} className="grupo-card">
              <h4 className="grupo-titulo">Grupo {g.nome}</h4>

              <div className="grupo-tabela-wrapper">
                <table className="grupo-tabela">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th className="col-nome">Jogador</th>
                      <th>P</th>
                      <th>J</th>
                      <th>V</th>
                      <th>E</th>
                      <th>D</th>
                      <th>GP</th>
                      <th>GC</th>
                      <th>SG</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.classificacao.map((l) => (
                      <tr key={l.jogadorClubeId} style={{ borderLeft: `4px solid ${l.zonaCor || 'transparent'}` }}>
                        <td>{l.posicaoGrupo}</td>
                        <td className="col-nome">
                          <div className="grupo-jogador">
                            {l.imagemClube && <img src={l.imagemClube} alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />}
                            <div>
                              <span className="c-nome">{l.nomeJogador}</span>
                              <span className="c-clube">{l.nomeClube}</span>
                            </div>
                          </div>
                        </td>
                        <td className="col-pontos">{l.pontos}</td>
                        <td>{l.jogos}</td>
                        <td>{l.vitorias}</td>
                        <td>{l.empates}</td>
                        <td>{l.derrotas}</td>
                        <td>{l.golsPro}</td>
                        <td>{l.golsContra}</td>
                        <td>{l.saldoGols}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {rodadas.map((r) => (
                <div key={r} className="grupo-rodada">
                  <span className="grupo-rodada-titulo">Rodada {r}</span>
                  {g.partidas
                    .filter((p) => p.rodada === r)
                    .map((p) => (
                      <div key={p.id} className={`grupo-partida ${p.realizada ? 'realizada' : ''} ${p.anulada ? 'anulada' : ''}`}>
                        <span className="gp-time gp-mandante">{p.mandanteNome}</span>
                        <span className="gp-placar">
                          {p.realizada ? `${p.golsMandante} x ${p.golsVisitante}` : 'x'}
                          {p.wo && <small> W.O.</small>}
                        </span>
                        <span className="gp-time gp-visitante">{p.visitanteNome}</span>
                        {isAdmin && !p.anulada && (
                          <span className="gp-acoes">
                            {p.realizada ? (
                              <button type="button" title="Desfazer resultado" onClick={() => desfazer(p)}>
                                <Undo2 size={14} />
                              </button>
                            ) : (
                              <button type="button" title="Lançar resultado" onClick={() => setEditando(p)}>
                                <Pencil size={14} />
                              </button>
                            )}
                          </span>
                        )}
                      </div>
                    ))}
                </div>
              ))}
            </section>
          );
        })}
      </div>

      {popupConfig && (
        <PopupConfigurarGrupos faseId={faseId} onClose={() => setPopupConfig(false)} onSuccess={carregar} />
      )}

      {editando && (
        <PopupResultadoGrupo
          faseId={faseId}
          partida={editando}
          onClose={() => setEditando(null)}
          onSaved={() => {
            setEditando(null);
            carregar();
          }}
        />
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Popup simples de resultado (placar, cartões e W.O.)
// ---------------------------------------------------------------------------

interface ResultadoProps {
  faseId: string;
  partida: PartidaGrupo;
  onClose: () => void;
  onSaved: () => void;
}

const PopupResultadoGrupo: React.FC<ResultadoProps> = ({ faseId, partida, onClose, onSaved }) => {
  const [gm, setGm] = useState(0);
  const [gv, setGv] = useState(0);
  const [wo, setWo] = useState(false);
  const [cam, setCam] = useState(0);
  const [cvm, setCvm] = useState(0);
  const [cav, setCav] = useState(0);
  const [cvv, setCvv] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const [error, setError] = useState('');

  const num = (v: string) => Math.max(0, Number.parseInt(v || '0', 10) || 0);

  const salvar = async () => {
    setSalvando(true);
    setError('');
    try {
      await API.post(`/fase-torneio/${faseId}/grupos/partidas/${partida.id}/resultado`, {
        golsMandante: gm,
        golsVisitante: gv,
        wo,
        cartoesAmarelosMandante: cam,
        cartoesVermelhosMandante: cvm,
        cartoesAmarelosVisitante: cav,
        cartoesVermelhosVisitante: cvv,
      });
      onSaved();
    } catch (e: any) {
      const m = e.response?.data?.error || e.response?.data || 'Erro ao registrar resultado.';
      setError(typeof m === 'string' ? m : JSON.stringify(m));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="popup-overlay">
      <div className="popup-content sorteio-popup-width">
        <button className="popup-close-btn" onClick={onClose}>
          <X size={20} />
        </button>
        <div className="popup-header-fixed">
          <h2 className="popup-title">Resultado</h2>
          <p className="popup-subtitle">Rodada {partida.rodada}</p>
        </div>

        <div className="popup-body-scroll custom-scrollbar">
          {error && <div className="temporada-error-msg">{error}</div>}

          <div className="resultado-linha">
            <span className="resultado-nome">{partida.mandanteNome}</span>
            <input type="number" min={0} value={gm} onChange={(e) => setGm(num(e.target.value))} />
            <span>x</span>
            <input type="number" min={0} value={gv} onChange={(e) => setGv(num(e.target.value))} />
            <span className="resultado-nome">{partida.visitanteNome}</span>
          </div>

          <div className="resultado-cartoes">
            <label>Amarelos mandante<input type="number" min={0} value={cam} onChange={(e) => setCam(num(e.target.value))} /></label>
            <label>Vermelhos mandante<input type="number" min={0} value={cvm} onChange={(e) => setCvm(num(e.target.value))} /></label>
            <label>Amarelos visitante<input type="number" min={0} value={cav} onChange={(e) => setCav(num(e.target.value))} /></label>
            <label>Vermelhos visitante<input type="number" min={0} value={cvv} onChange={(e) => setCvv(num(e.target.value))} /></label>
          </div>

          <label className="resultado-wo">
            <input type="checkbox" checked={wo} onChange={(e) => setWo(e.target.checked)} /> W.O.
          </label>
        </div>

        <div className="popup-footer-fixed">
          <button type="button" className="submit-season-btn" onClick={salvar} disabled={salvando}>
            <Check size={16} style={{ marginRight: 6 }} /> {salvando ? 'Salvando...' : 'Confirmar resultado'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SecaoGrupos;
