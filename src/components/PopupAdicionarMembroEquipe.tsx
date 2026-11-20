import React, { useMemo, useState } from 'react';
import { X, UserPlus, AlertCircle, Search } from 'lucide-react';
import { API } from '../services/api';
import { extrairErro } from '../utils/extrairErro';
import type { CandidatoEquipe, EquipeResumoDTO } from '../types/equipe';
import './PopupNovaFase.css';
import './PopupEquipe.css';

interface PopupAdicionarMembroEquipeProps {
  faseId: string;
  equipes: EquipeResumoDTO[];
  candidatos: CandidatoEquipe[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function PopupAdicionarMembroEquipe({
  faseId,
  equipes,
  candidatos,
  onClose,
  onSuccess,
}: PopupAdicionarMembroEquipeProps) {
  const [fadeout, setFadeout] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [equipeId, setEquipeId] = useState(equipes[0]?.id ?? '');
  const [busca, setBusca] = useState('');
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());

  const handleClose = () => {
    setFadeout(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const filtrados = useMemo(() => {
    const t = busca.trim().toLowerCase();
    if (!t) return candidatos;
    return candidatos.filter(
      (c) => c.nomeJogador.toLowerCase().includes(t) || c.nomeClube.toLowerCase().includes(t)
    );
  }, [candidatos, busca]);

  const alternar = (jogadorClubeId: string) => {
    setSelecionados((prev) => {
      const novo = new Set(prev);
      if (novo.has(jogadorClubeId)) novo.delete(jogadorClubeId);
      else novo.add(jogadorClubeId);
      return novo;
    });
  };

  const selecionarFiltrados = () => {
    setSelecionados((prev) => {
      const novo = new Set(prev);
      filtrados.forEach((c) => novo.add(c.jogadorClubeId));
      return novo;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!equipeId) {
      setError('Selecione a equipe.');
      return;
    }
    if (selecionados.size === 0) {
      setError('Selecione pelo menos um jogador.');
      return;
    }

    setLoading(true);
    try {
      await API.post(`/equipe/${equipeId}/membros`, {
        faseId,
        jogadorClubeIds: Array.from(selecionados),
      });
      onSuccess();
      handleClose();
    } catch (err) {
      setError(extrairErro(err, 'Erro ao adicionar jogadores à equipe.'));
    } finally {
      setLoading(false);
    }
  };

  const semEquipes = equipes.length === 0;

  return (
    <div className={`popup-overlay ${fadeout ? 'fade-out' : ''}`}>
      <div className="popup-content nova-fase-popup-width-extended">
        <button className="popup-close-btn" onClick={handleClose}>
          <X size={20} />
        </button>

        <div className="popup-header-fixed">
          <div className="icon-badge-wrapper fase-badge">
            <UserPlus size={28} />
          </div>
          <h2 className="popup-title">Adicionar à Equipe</h2>
          <p className="popup-subtitle">Inclua jogadores da fase no elenco de uma equipe</p>
        </div>

        <div className="popup-body-scroll custom-scrollbar">
          <form onSubmit={handleSubmit} className="nova-fase-form" id="form-membro-equipe">
            {semEquipes ? (
              <div className="eq-empty">Nenhuma equipe criada neste torneio. Crie uma equipe primeiro.</div>
            ) : (
              <>
                <div className="form-group">
                  <label>Equipe <span className="required-star">*</span></label>
                  <select
                    className="nf-select"
                    value={equipeId}
                    onChange={(e) => setEquipeId(e.target.value)}
                  >
                    {equipes.map((eq) => (
                      <option key={eq.id} value={eq.id}>{eq.nome}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Jogadores sem equipe <span className="required-star">*</span></label>

                  {candidatos.length === 0 ? (
                    <div className="eq-empty">
                      Todos os participantes desta fase já têm equipe. Para incluir alguém novo, use "Add Jogador" primeiro.
                    </div>
                  ) : (
                    <>
                      <div style={{ position: 'relative' }}>
                        <Search
                          size={16}
                          style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}
                        />
                        <input
                          className="nf-input"
                          type="text"
                          placeholder="Filtrar por jogador ou clube"
                          value={busca}
                          onChange={(e) => setBusca(e.target.value)}
                          style={{ paddingLeft: 36 }}
                        />
                      </div>

                      <div className="eq-toolbar">
                        <span>{selecionados.size} selecionado(s)</span>
                        <span style={{ display: 'flex', gap: 12 }}>
                          <button type="button" className="eq-link-btn" onClick={selecionarFiltrados}>
                            Selecionar listados
                          </button>
                          <button type="button" className="eq-link-btn" onClick={() => setSelecionados(new Set())}>
                            Limpar
                          </button>
                        </span>
                      </div>

                      <div className="eq-list">
                        {filtrados.map((c) => {
                          const marcado = selecionados.has(c.jogadorClubeId);
                          return (
                            <label key={c.jogadorClubeId} className={`eq-item ${marcado ? 'selected' : ''}`}>
                              <input
                                type="checkbox"
                                className="eq-check"
                                checked={marcado}
                                onChange={() => alternar(c.jogadorClubeId)}
                              />
                              <div className="eq-item-info">
                                <span className="eq-item-name">{c.nomeJogador}</span>
                                <span className="eq-item-sub">{c.nomeClube}</span>
                              </div>
                            </label>
                          );
                        })}
                        {filtrados.length === 0 && <div className="eq-empty">Nenhum jogador encontrado.</div>}
                      </div>
                    </>
                  )}

                  <p className="eq-hint">
                    O elenco só pode ser alterado enquanto a fase ainda não tem partidas geradas.
                  </p>
                </div>
              </>
            )}

            {error && (
              <div className="nf-error-msg">
                <AlertCircle size={16} />
                {error}
              </div>
            )}
          </form>
        </div>

        <div className="popup-footer-fixed">
          <button
            type="submit"
            form="form-membro-equipe"
            className="submit-fase-btn"
            disabled={loading || semEquipes || candidatos.length === 0}
          >
            {loading ? <div className="popup-spinner-small"></div> : 'Adicionar à Equipe'}
          </button>
        </div>
      </div>
    </div>
  );
}