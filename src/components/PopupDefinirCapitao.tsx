import React, { useMemo, useState } from 'react';
import { X, Crown, AlertCircle } from 'lucide-react';
import { API } from '../services/api';
import { extrairErro } from '../utils/extrairErro';
import type { EquipeResumoDTO, MembroEquipeDTO } from '../types/equipe';
import './PopupNovaFase.css';
import './PopupEquipe.css';

interface PopupDefinirCapitaoProps {
  equipes: EquipeResumoDTO[];
  membrosPorEquipe: Record<string, MembroEquipeDTO[]>;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PopupDefinirCapitao({
  equipes,
  membrosPorEquipe,
  onClose,
  onSuccess,
}: PopupDefinirCapitaoProps) {
  const [fadeout, setFadeout] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [equipeId, setEquipeId] = useState(equipes[0]?.id ?? '');
  const [novoCapitaoId, setNovoCapitaoId] = useState('');

  const handleClose = () => {
    setFadeout(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const equipe = useMemo(() => equipes.find((e) => e.id === equipeId) ?? null, [equipes, equipeId]);
  const membros = membrosPorEquipe[equipeId] ?? [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!equipeId || !novoCapitaoId) {
      setError('Selecione a equipe e o novo capitão.');
      return;
    }

    setLoading(true);
    try {
      await API.patch(`/equipe/${equipeId}/capitao`, { novoCapitaoId });
      onSuccess();
      handleClose();
    } catch (err) {
      setError(extrairErro(err, 'Erro ao trocar o capitão.'));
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
            <Crown size={28} />
          </div>
          <h2 className="popup-title">Definir Capitão</h2>
          <p className="popup-subtitle">Escolha um membro do elenco como novo capitão</p>
        </div>

        <div className="popup-body-scroll custom-scrollbar">
          <form onSubmit={handleSubmit} className="nova-fase-form" id="form-capitao">
            {semEquipes ? (
              <div className="eq-empty">Nenhuma equipe criada neste torneio.</div>
            ) : (
              <>
                <div className="form-group">
                  <label>Equipe <span className="required-star">*</span></label>
                  <select
                    className="nf-select"
                    value={equipeId}
                    onChange={(e) => {
                      setEquipeId(e.target.value);
                      setNovoCapitaoId('');
                    }}
                  >
                    {equipes.map((eq) => (
                      <option key={eq.id} value={eq.id}>{eq.nome}</option>
                    ))}
                  </select>
                  {equipe && <p className="eq-hint">Capitão atual: {equipe.capitaoNome}</p>}
                </div>

                <div className="form-group">
                  <label>Novo capitão <span className="required-star">*</span></label>

                  {membros.length === 0 ? (
                    <div className="eq-empty">
                      Esta equipe ainda não tem membros nesta fase. Adicione jogadores ao elenco primeiro.
                    </div>
                  ) : (
                    <div className="eq-list">
                      {membros.map((m) => {
                        const atual = m.jogadorId === equipe?.capitaoId;
                        return (
                          <button
                            key={m.participacaoId}
                            type="button"
                            disabled={atual}
                            className={`eq-item ${novoCapitaoId === m.jogadorId ? 'selected' : ''} ${atual ? 'current' : ''}`}
                            onClick={() => setNovoCapitaoId(m.jogadorId)}
                            style={atual ? { cursor: 'default', opacity: 0.85 } : undefined}
                          >
                            <div className="eq-item-info">
                              <span className="eq-item-name">{m.nome}</span>
                              <span className="eq-item-sub">{m.clubeNome}</span>
                            </div>
                            {atual && (
                              <span className="eq-badge-capitao">
                                <Crown size={12} /> Capitão atual
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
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
            form="form-capitao"
            className="submit-fase-btn"
            disabled={loading || semEquipes || !novoCapitaoId}
          >
            {loading ? <div className="popup-spinner-small"></div> : 'Definir Capitão'}
          </button>
        </div>
      </div>
    </div>
  );
}