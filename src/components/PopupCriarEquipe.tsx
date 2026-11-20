import React, { useEffect, useState } from 'react';
import { X, Users, AlertCircle, ImagePlus, Search } from 'lucide-react';
import { API } from '../services/api';
import { extrairErro } from '../utils/extrairErro';
import type { JogadorBuscaDTO } from '../types/equipe';
import './PopupNovaFase.css';
import './PopupEquipe.css';

interface PopupCriarEquipeProps {
  torneioId: string;
  onClose: () => void;
  onSuccess: () => void;
}

const TAMANHO_MAXIMO_IMAGEM = 2 * 1024 * 1024;

export default function PopupCriarEquipe({ torneioId, onClose, onSuccess }: PopupCriarEquipeProps) {
  const [fadeout, setFadeout] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [nome, setNome] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [termo, setTermo] = useState('');
  const [resultados, setResultados] = useState<JogadorBuscaDTO[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [capitao, setCapitao] = useState<JogadorBuscaDTO | null>(null);

  const handleClose = () => {
    setFadeout(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  useEffect(() => {
    if (!arquivo) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(arquivo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [arquivo]);

  useEffect(() => {
    const t = termo.trim();
    if (capitao || t.length < 3) {
      setResultados([]);
      return;
    }

    let cancelado = false;
    const timer = setTimeout(async () => {
      setBuscando(true);
      try {
        const response = await API.get('/jogador/busca-rapida', { params: { termo: t } });
        const data = response.data as JogadorBuscaDTO[];
        if (!cancelado) setResultados(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelado) setResultados([]);
      } finally {
        if (!cancelado) setBuscando(false);
      }
    }, 350);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [termo, capitao]);

  const handleArquivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setError('');

    // Permite selecionar o mesmo arquivo novamente depois
    e.target.value = '';

    if (!file) {
      setArquivo(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      setError('Envie um arquivo de imagem.');
      return;
    }
    if (file.size > TAMANHO_MAXIMO_IMAGEM) {
      setError('A imagem deve ter no máximo 2 MB.');
      return;
    }
    setArquivo(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!nome.trim()) {
      setError('Informe o nome da equipe.');
      return;
    }
    if (!capitao) {
      setError('Selecione o capitão da equipe.');
      return;
    }

    setLoading(true);
    try {
      let imagemUrl: string | undefined;

      if (arquivo) {
        const form = new FormData();
        form.append('file', arquivo);
        const upload = await API.post('/equipe/imagem', form, {
          // Remove o application/json padrão da instância para o navegador
          // montar o multipart/form-data com o boundary correto.
          headers: { 'Content-Type': undefined },
        });
        imagemUrl = (upload.data as { url: string }).url;
      }

      await API.post('/equipe', {
        nome: nome.trim(),
        imagem: imagemUrl,
        torneioId,
        capitaoId: capitao.id,
      });

      onSuccess();
      handleClose();
    } catch (err) {
      setError(extrairErro(err, 'Erro ao criar equipe.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`popup-overlay ${fadeout ? 'fade-out' : ''}`}>
      <div className="popup-content nova-fase-popup-width-extended">
        <button className="popup-close-btn" onClick={handleClose}>
          <X size={20} />
        </button>

        <div className="popup-header-fixed">
          <div className="icon-badge-wrapper fase-badge">
            <Users size={28} />
          </div>
          <h2 className="popup-title">Nova Equipe</h2>
          <p className="popup-subtitle">Defina o nome, a imagem e o capitão do clã</p>
        </div>

        <div className="popup-body-scroll custom-scrollbar">
          <form onSubmit={handleSubmit} className="nova-fase-form" id="form-equipe">
            <div className="form-group">
              <label>Nome da Equipe <span className="required-star">*</span></label>
              <input
                className="nf-input"
                type="text"
                placeholder="Ex: Clube dos Vencedores"
                maxLength={100}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Imagem (opcional)</label>
              <div className="eq-image-row">
                <div className="eq-image-box">
                  {preview ? <img src={preview} alt="Prévia da equipe" /> : <ImagePlus size={26} />}
                </div>
                <div>
                  <label className="eq-file-btn">
                    <ImagePlus size={16} /> {arquivo ? 'Trocar imagem' : 'Escolher imagem'}
                    <input type="file" accept="image/*" onChange={handleArquivo} style={{ display: 'none' }} />
                  </label>
                  <p className="eq-hint">PNG ou JPG, até 2 MB. A imagem é hospedada no ImgBB.</p>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label>Capitão <span className="required-star">*</span></label>

              {capitao ? (
                <div className="eq-capitao-chip">
                  <span>{capitao.nome}{capitao.discord ? ` · ${capitao.discord}` : ''}</span>
                  <button
                    type="button"
                    className="eq-chip-remove"
                    title="Escolher outro capitão"
                    onClick={() => {
                      setCapitao(null);
                      setTermo('');
                    }}
                  >
                    <X size={16} />
                  </button>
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
                      placeholder="Buscar jogador (mín. 3 letras)"
                      value={termo}
                      onChange={(e) => setTermo(e.target.value)}
                      style={{ paddingLeft: 36 }}
                    />
                  </div>

                  {buscando && <p className="eq-hint">Buscando...</p>}

                  {resultados.length > 0 && (
                    <div className="eq-list" style={{ marginTop: 8 }}>
                      {resultados.map((j) => (
                        <button
                          key={j.id}
                          type="button"
                          className="eq-item"
                          onClick={() => {
                            setCapitao(j);
                            setResultados([]);
                          }}
                        >
                          <div className="eq-item-info">
                            <span className="eq-item-name">{j.nome}</span>
                            {j.discord && <span className="eq-item-sub">{j.discord}</span>}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {!buscando && termo.trim().length >= 3 && resultados.length === 0 && (
                    <p className="eq-hint">Nenhum jogador encontrado.</p>
                  )}
                </>
              )}
              <p className="eq-hint">
                O capitão precisa estar inscrito na temporada do torneio e deve ser incluído no elenco da equipe depois.
              </p>
            </div>

            {error && (
              <div className="nf-error-msg">
                <AlertCircle size={16} />
                {error}
              </div>
            )}
          </form>
        </div>

        <div className="popup-footer-fixed">
          <button type="submit" form="form-equipe" className="submit-fase-btn" disabled={loading}>
            {loading ? <div className="popup-spinner-small"></div> : 'Criar Equipe'}
          </button>
        </div>
      </div>
    </div>
  );
}