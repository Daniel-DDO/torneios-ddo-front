import React, { useState, useEffect } from 'react';
import { API } from '../services/api';
import { extrairErro } from '../utils/extrairErro';
import './PopupConcederTitulo.css';
import './PopupFinalizarLiga.css';

interface Titulo {
    id: string;
    nome: string;
    imagem: string;
    descricao?: string;
}

interface FinalizarLigaResultado {
    equipeCampeaId: string;
    equipeCampeaNome: string;
    titulosConcedidos: number;
}

interface EquipeLider {
    nome: string;
    imagem?: string | null;
    pontos: number;
    membros: number;
}

interface PopupFinalizarLigaProps {
    faseId: string;
    edicaoPadrao: string;
    lider: EquipeLider | null;
    onClose: () => void;
    onSuccess?: () => void;
}

const PopupFinalizarLiga: React.FC<PopupFinalizarLigaProps> = ({
    faseId,
    edicaoPadrao,
    lider,
    onClose,
    onSuccess,
}) => {
    const [fadeout, setFadeout] = useState(false);
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(true);
    const [error, setError] = useState('');

    const [titulos, setTitulos] = useState<Titulo[]>([]);
    const [selectedTituloId, setSelectedTituloId] = useState('');
    const [nomeEdicao, setNomeEdicao] = useState(edicaoPadrao);
    const [confirmado, setConfirmado] = useState(false);

    const [resultado, setResultado] = useState<FinalizarLigaResultado | null>(null);

    useEffect(() => {
        const fetchTitulos = async () => {
            try {
                const res = await API.get('/titulos/ativos');
                setTitulos(Array.isArray(res.data) ? res.data : []);
            } catch (err) {
                console.error('Erro ao carregar títulos:', err);
                setError('Falha ao carregar a lista de títulos.');
            } finally {
                setInitialLoading(false);
            }
        };
        fetchTitulos();
    }, []);

    const handleClose = () => {
        setFadeout(true);
        setTimeout(() => {
            onClose();
        }, 300);
    };

    const handleFinalizar = async () => {
        setError('');
        if (!selectedTituloId) {
            setError('Selecione o título que será concedido.');
            return;
        }
        if (!nomeEdicao.trim()) {
            setError('Informe o nome da edição.');
            return;
        }
        if (!confirmado) {
            setError('Confirme que deseja finalizar a liga.');
            return;
        }

        setLoading(true);
        try {
            const response = await API.post<FinalizarLigaResultado>(
                `/equipe/fase/${faseId}/finalizar`,
                { tituloId: selectedTituloId, nomeEdicao: nomeEdicao.trim() }
            );
            setResultado(response.data);
            if (onSuccess) onSuccess();
        } catch (err) {
            setError(extrairErro(err, 'Erro ao finalizar a liga.'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`popup-overlay ${fadeout ? 'fade-out' : ''}`}>
            <div className="popup-content conceder-popup-width">

                <button className="popup-close-btn" onClick={handleClose}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>

                <div className="popup-header-fixed">
                    <div className="icon-badge-gold">
                        {resultado ? (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="32" height="32">
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        ) : (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="32" height="32">
                                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                                <path d="M4 22h16"></path>
                                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path>
                                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path>
                                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path>
                            </svg>
                        )}
                    </div>
                    <h2 className="popup-title">
                        {resultado ? 'Liga Finalizada!' : 'Finalizar Liga'}
                    </h2>
                    <p className="popup-subtitle">
                        {resultado
                            ? 'Os títulos foram entregues a toda a equipe campeã'
                            : 'A equipe líder é consagrada campeã e todos os jogadores recebem o título'}
                    </p>
                </div>

                <div className="popup-body-scroll custom-scrollbar">
                    {initialLoading ? (
                        <div style={{ textAlign: 'center', padding: '40px' }}>
                            <div className="popup-spinner-small" style={{ borderColor: '#2563eb', borderTopColor: 'transparent', margin: '0 auto' }}></div>
                            <p style={{ marginTop: '10px', color: '#666' }}>Carregando dados...</p>
                        </div>
                    ) : resultado ? (
                        <div className="success-view">
                            <div className="finalizar-champion-badge">🏆</div>
                            <h3 className="success-title">{resultado.equipeCampeaNome}</h3>
                            <p className="success-desc">
                                {resultado.titulosConcedidos} título{resultado.titulosConcedidos === 1 ? '' : 's'} concedido
                                {resultado.titulosConcedidos === 1 ? '' : 's'} (um para cada jogador, com o respectivo clube).
                            </p>
                        </div>
                    ) : (
                        <div className="conceder-form">

                            {lider ? (
                                <div className="finalizar-lider-card">
                                    {lider.imagem ? (
                                        <img src={lider.imagem} alt={lider.nome} className="finalizar-lider-img" />
                                    ) : (
                                        <div className="finalizar-lider-img finalizar-lider-fallback">
                                            {lider.nome.trim().charAt(0).toUpperCase() || '?'}
                                        </div>
                                    )}
                                    <div className="finalizar-lider-info">
                                        <span className="finalizar-lider-label">Líder atual (campeã se finalizar agora)</span>
                                        <span className="finalizar-lider-nome">{lider.nome}</span>
                                        <span className="finalizar-lider-sub">
                                            {lider.pontos} pts · {lider.membros} jogadores receberão o título
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <div className="conceder-error-msg" style={{ marginTop: 0 }}>
                                    Nenhuma equipe classificada nesta fase.
                                </div>
                            )}

                            <div className="form-group">
                                <label>Edição / Temporada</label>
                                <input
                                    className="conceder-input"
                                    value={nomeEdicao}
                                    onChange={(e) => setNomeEdicao(e.target.value)}
                                    placeholder="Ex: Torneio dos Clãs - Temporada 5"
                                />
                            </div>

                            <div className="form-group">
                                <label>Selecione o Título</label>
                                <div className="titles-grid custom-scrollbar">
                                    {titulos.map((t) => (
                                        <div
                                            key={t.id}
                                            className={`title-card ${selectedTituloId === t.id ? 'selected' : ''}`}
                                            onClick={() => setSelectedTituloId(t.id)}
                                        >
                                            {t.imagem ? (
                                                <img src={t.imagem} alt={t.nome} />
                                            ) : (
                                                <div style={{ width: 40, height: 40, background: '#eee', borderRadius: '50%', marginBottom: 8 }}></div>
                                            )}
                                            <span>{t.nome}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="finalizar-aviso">
                                Só é possível finalizar quando todas as partidas da fase estiverem realizadas ou anuladas.
                                Se algum jogador já tiver este título nesta edição, nada é concedido.
                            </div>

                            <label className="finalizar-confirm">
                                <input
                                    type="checkbox"
                                    checked={confirmado}
                                    onChange={(e) => setConfirmado(e.target.checked)}
                                />
                                <span>Confirmo que a liga acabou e quero conceder os títulos.</span>
                            </label>

                            {error && <div className="conceder-error-msg">{error}</div>}
                        </div>
                    )}
                </div>

                <div className="popup-footer-fixed">
                    {resultado ? (
                        <button type="button" className="conceder-btn close-success" onClick={handleClose}>
                            Fechar
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="conceder-btn"
                            onClick={handleFinalizar}
                            disabled={loading || initialLoading || !lider}
                        >
                            {loading ? <div className="popup-spinner-small"></div> : 'Finalizar Liga e Conceder Títulos'}
                        </button>
                    )}
                </div>

            </div>
        </div>
    );
};

export default PopupFinalizarLiga;