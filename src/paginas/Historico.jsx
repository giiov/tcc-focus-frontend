import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MessageCircle, Trash2 } from "lucide-react";
import { chamarApi } from "../lib/api";

const TAMANHO_PAGINA = 20;

function formatarTamanho(bytes) {
  if (!Number.isFinite(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function formatarData(iso) {
  return new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function Historico() {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [carregandoMais, setCarregandoMais] = useState(false);
  const [temMais, setTemMais] = useState(false);
  const [erro, setErro] = useState("");
  //id da conversão que está virando conversa (trava o botão enquanto a api responde)
  const [criandoId, setCriandoId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let ativo = true;

    chamarApi(`/conversoes?limite=${TAMANHO_PAGINA}&inicio=0`)
      .then((pagina) => {
        if (!ativo) return;
        setItens(pagina);
        setTemMais(pagina.length === TAMANHO_PAGINA);
      })
      .catch((falha) => {
        if (ativo) setErro(falha.message);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  async function carregarMais() {
    setCarregandoMais(true);
    setErro("");

    try {
      const pagina = await chamarApi(
        `/conversoes?limite=${TAMANHO_PAGINA}&inicio=${itens.length}`
      );
      setItens((atuais) => [...atuais, ...pagina]);
      setTemMais(pagina.length === TAMANHO_PAGINA);
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setCarregandoMais(false);
    }
  }

  async function apagar(item) {
    if (!window.confirm(`Apagar "${item.nome_arquivo}" do histórico?`)) return;

    setErro("");

    try {
      await chamarApi(`/conversoes/${item.id}`, { method: "DELETE" });
      setItens((atuais) => atuais.filter((outro) => outro.id !== item.id));
    } catch (falha) {
      setErro(falha.message);
    }
  }

  //cria uma conversa vinculada à conversão e abre a Ada já nela
  async function conversarComAda(item) {
    if (criandoId) return;

    setCriandoId(item.id);
    setErro("");

    try {
      const conversa = await chamarApi("/conversas", {
        method: "POST",
        json: { conversao_id: item.id },
      });
      //o id vai junto na navegação: a página da Ada sabe qual conversa abrir
      navigate("/assistente", { state: { conversaId: conversa.id } });
    } catch (falha) {
      setErro(falha.message);
      setCriandoId(null);
    }
  }

  async function limparTudo() {
    if (!window.confirm("Apagar todo o histórico de conversões?")) return;

    setErro("");

    try {
      await chamarApi("/conversoes", { method: "DELETE" });
      setItens([]);
      setTemMais(false);
    } catch (falha) {
      setErro(falha.message);
    }
  }

  return (
    <section className="historico">
      <div className="historico__topo">
        <h1 className="pagina__titulo">Histórico</h1>

        {itens.length > 0 && (
          <button type="button" className="historico__limpar" onClick={limparTudo}>
            <Trash2 size={15} aria-hidden="true" />
            Limpar histórico
          </button>
        )}
      </div>

      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}

      {carregando && (
        <p className="dica" role="status">
          Carregando...
        </p>
      )}

      {!carregando && !erro && itens.length === 0 && (
        <div className="cartao-vidro">
          <p className="dica">
            Nenhum arquivo convertido ainda. <Link to="/app">Envie um arquivo na aba Início</Link>.
          </p>
        </div>
      )}

      {itens.length > 0 && (
        <ul className="historico__lista">
          {itens.map((item) => (
            <li key={item.id} className="cartao-vidro historico__item">
              <div>
                <div className="historico__nome">{item.nome_arquivo}</div>

                <ul className="historico__meta">
                  <li className="historico__formato">{item.formato.toUpperCase()}</li>
                  <li>{item.total_linhas.toLocaleString("pt-BR")} linhas</li>
                  <li>{formatarTamanho(item.tamanho_bytes)}</li>
                  <li>{formatarData(item.criado_em)}</li>
                </ul>
              </div>

              <div className="historico__acoes">
                <button
                  type="button"
                  className="historico__conversar"
                  onClick={() => conversarComAda(item)}
                  disabled={!item.tem_arquivo || Boolean(criandoId)}
                  aria-label={
                    item.tem_arquivo
                      ? `Conversar com a Ada sobre ${item.nome_arquivo}`
                      : `Conversar com a Ada sobre ${item.nome_arquivo} (indisponível: o arquivo desta conversão não foi guardado)`
                  }
                  title={
                    item.tem_arquivo
                      ? "Abrir uma conversa com a Ada sobre este arquivo"
                      : "O arquivo desta conversão não foi guardado (ela é anterior a este recurso)"
                  }
                >
                  <MessageCircle size={15} aria-hidden="true" />
                  {criandoId === item.id ? "Abrindo..." : "Conversar com a Ada"}
                </button>

                <button
                  type="button"
                  className="historico__apagar"
                  onClick={() => apagar(item)}
                  aria-label={`Apagar ${item.nome_arquivo}`}
                  title="Apagar do histórico"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {temMais && (
        <button type="button" className="botao" onClick={carregarMais} disabled={carregandoMais}>
          {carregandoMais ? "Carregando..." : "Carregar mais"}
        </button>
      )}
    </section>
  );
}

export default Historico;
