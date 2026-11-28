import React, { useState } from 'react';
import {
  extrairMensagemErro,
  registrarResultadoAmistoso,
  VALOR_PARTICIPACAO_AMISTOSO,
} from '../services/amistosoService';
import type { Amistoso } from '../services/amistosoService';
import './PopupAmistoso.css';

interface PopupRegistrarAmistosoProps {
  amistoso: Amistoso;
  onClose: () => void;
  onSuccess: () => void;
}

const paraNumero = (valor: string): number => (valor.trim() === '' ? NaN : Number(valor));
const ehInteiroNaoNegativo = (n: number): boolean => Number.isInteger(n) && n >= 0;

const PopupRegistrarAmistoso: React.FC<PopupRegistrarAmistosoProps> = ({ amistoso, onClose, onSuccess }) => {
  const corrigindo = amistoso.realizada;

  const [fadeout, setFadeout] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [golsMandante, setGolsMandante] = useState(amistoso.golsMandante?.toString() ?? '');
  const [golsVisitante, setGolsVisitante] = useState(amistoso.golsVisitante?.toString() ?? '');
  const [wo, setWo] = useState(amistoso.wo);
  const [amarelosMandante, setAmarelosMandante] = useState(String(amistoso.cartoesAmarelosMandante ?? 0));
  const [vermelhosMandante, setVermelhosMandante] = useState(String(amistoso.cartoesVermelhosMandante ?? 0));
  const [amarelosVisitante, setAmarelosVisitante] = useState(String(amistoso.cartoesAmarelosVisitante ?? 0));
  const [vermelhosVisitante, setVermelhosVisitante] = useState(String(amistoso.cartoesVermelhosVisitante ?? 0));
  const [linkPartida, setLinkPartida] = useState(amistoso.linkPartida ?? '');

  const handleClose = () => {
    setFadeout(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const handleSubmit = async () => {
    const gm = paraNumero(golsMandante);
    const gv = paraNumero(golsVisitante);

    if (!ehInteiroNaoNegativo(gm) || !ehInteiroNaoNegativo(gv)) {
      setError('Informe o placar com números inteiros iguais ou maiores que zero.');
      return;
    }

    if (wo && gm === gv) {
      setError('Em W.O. o placar precisa ter um vencedor (não pode ser empate).');
      return;
    }

    const cartoes = [
      amarelosMandante === '' ? 0 : paraNumero(amarelosMandante),
      vermelhosMandante === '' ? 0 : paraNumero(vermelhosMandante),
      amarelosVisitante === '' ? 0 : paraNumero(amarelosVisitante),
      vermelhosVisitante === '' ? 0 : paraNumero(vermelhosVisitante),
    ];

    if (cartoes.some((c) => !ehInteiroNaoNegativo(c))) {
      setError('Os cartões precisam ser números inteiros iguais ou maiores que zero.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await registrarResultadoAmistoso(amistoso.id, {
        golsMandante: gm,
        golsVisitante: gv,
        wo,
        cartoesAmarelosMandante: cartoes[0],
        cartoesVermelhosMandante: cartoes[1],
        cartoesAmarelosVisitante: cartoes[2],
        cartoesVermelhosVisitante: cartoes[3],
        linkPartida: linkPartida.trim() ? linkPartida.trim() : null,
      });

      setFadeout(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 300);
    } catch (err: any) {
      setError(extrairMensagemErro(err, 'Erro ao registrar o resultado.'));
    } finally {
      setLoading(false);
    }
  };

  const valorFormatado = VALOR_PARTICIPACAO_AMISTOSO.toLocaleString('pt-BR');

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
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </div>
          <h2 className="pam-title">{corrigindo ? 'Corrigir Resultado' : 'Registrar Resultado'}</h2>
        </div>

        <div className="pam-body pam-scrollbar">
          <div className="pam-match-summary">
            <div className="pam-match-side">
              <span className="pam-match-club">{amistoso.mandante.clubeNome}</span>
              <span className="pam-match-player">{amistoso.mandante.jogadorNome}</span>
            </div>
            <span className="pam-match-x">x</span>
            <div className="pam-match-side">
              <span className="pam-match-club">{amistoso.visitante.clubeNome}</span>
              <span className="pam-match-player">{amistoso.visitante.jogadorNome}</span>
            </div>
          </div>

          <div className="pam-score-row">
            <div className="pam-field pam-field-center">
              <label className="pam-label">Gols mandante</label>
              <input
                type="number"
                min={0}
                className="pam-input pam-input-score"
                value={golsMandante}
                onChange={(e) => setGolsMandante(e.target.value)}
                autoFocus
              />
            </div>
            <span className="pam-score-x">x</span>
            <div className="pam-field pam-field-center">
              <label className="pam-label">Gols visitante</label>
              <input
                type="number"
                min={0}
                className="pam-input pam-input-score"
                value={golsVisitante}
                onChange={(e) => setGolsVisitante(e.target.value)}
              />
            </div>
          </div>

          <label className="pam-checkbox">
            <input type="checkbox" checked={wo} onChange={(e) => setWo(e.target.checked)} />
            <span>Partida decidida por W.O.</span>
          </label>

          <div className="pam-section">
            <div className="pam-section-title">Cartões</div>
            <div className="pam-cards-grid">
              <div className="pam-field">
                <label className="pam-label">Amarelos (mandante)</label>
                <input
                  type="number"
                  min={0}
                  className="pam-input"
                  value={amarelosMandante}
                  onChange={(e) => setAmarelosMandante(e.target.value)}
                />
              </div>
              <div className="pam-field">
                <label className="pam-label">Vermelhos (mandante)</label>
                <input
                  type="number"
                  min={0}
                  className="pam-input"
                  value={vermelhosMandante}
                  onChange={(e) => setVermelhosMandante(e.target.value)}
                />
              </div>
              <div className="pam-field">
                <label className="pam-label">Amarelos (visitante)</label>
                <input
                  type="number"
                  min={0}
                  className="pam-input"
                  value={amarelosVisitante}
                  onChange={(e) => setAmarelosVisitante(e.target.value)}
                />
              </div>
              <div className="pam-field">
                <label className="pam-label">Vermelhos (visitante)</label>
                <input
                  type="number"
                  min={0}
                  className="pam-input"
                  value={vermelhosVisitante}
                  onChange={(e) => setVermelhosVisitante(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="pam-field">
            <label className="pam-label">Link da partida (opcional)</label>
            <input
              type="text"
              className="pam-input"
              placeholder="https://..."
              value={linkPartida}
              onChange={(e) => setLinkPartida(e.target.value)}
            />
          </div>

          <div className="pam-info">
            {wo
              ? `Em W.O., só o vencedor recebe D$ ${valorFormatado}.`
              : `Cada jogador recebe D$ ${valorFormatado} pela participação.`}
            {corrigindo &&
              ' Como este amistoso já tinha resultado, o saldo será ajustado automaticamente pela diferença, sem pagar em duplicidade.'}
          </div>

          {error && <div className="pam-error-msg">{error}</div>}
        </div>

        <div className="pam-footer">
          <button type="button" className="pam-btn" onClick={handleSubmit} disabled={loading}>
            {loading ? <div className="pam-spinner"></div> : corrigindo ? 'Salvar Correção' : 'Registrar Resultado'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PopupRegistrarAmistoso;