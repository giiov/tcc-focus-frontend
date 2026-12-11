import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import { chamarApi } from "../lib/api";

const TAMANHO_PAGINA = 50;

// Converte valores da API em texto, mantendo objetos (como Tags) legíveis.
function formatarCelula(valor) {
  if (valor === null || valor === undefined || valor === "") return "-";
  if (typeof valor === "object") return JSON.stringify(valor);
  return String(valor);
}

function Dados({ resultado }) {
  // O ID na URL permite reabrir uma conversão do histórico ou atualizar a página.
  // A tabela completa fica disponivel somente para a conversao atual da tela.
  const conversaoId = resultado?.conversao_id;
  // A página fica associada à conversão; ao abrir outra, começa na página 1
  // sem precisar sincronizar estado dentro de um efeito.
  const [estadoPagina, setEstadoPagina] = useState({ conversaoId, pagina: 1 });
  const pagina = estadoPagina.conversaoId === conversaoId ? estadoPagina.pagina : 1;
  const [dadosCarregados, setDadosCarregados] = useState(null);
  const dadosPagina = dadosCarregados && dadosCarregados.conversaoId === conversaoId
    ? dadosCarregados.resposta
    : null;
  const [carregando, setCarregando] = useState(false);
  const [baixando, setBaixando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!conversaoId) {
      return undefined;
    }

    let ativo = true;
    // A consulta começa ao trocar de página; o estado controla o feedback da requisição.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCarregando(true);
    setErro("");
    chamarApi(
      `/conversoes/${conversaoId}/dados?pagina=${pagina}&tamanho=${TAMANHO_PAGINA}`
    )
      .then((resposta) => {
        if (ativo) setDadosCarregados({ conversaoId, resposta });
      })
      .catch((falha) => {
        if (ativo) setErro(falha.message || "Não foi possível carregar esta página.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [conversaoId, pagina]);

  async function baixarCsv() {
    if (!conversaoId || baixando) return;

    setBaixando(true);
    setErro("");

    try {
      // O backend transmite o objeto do Storage; o navegador recebe o arquivo,
      // sem pedir a tabela inteira no JSON nem reconstruí-la a partir das páginas.
      const arquivo = await chamarApi(
        `/conversoes/${conversaoId}/download`,
        { responseType: "blob" }
      );
      const url = URL.createObjectURL(arquivo);
      const link = document.createElement("a");
      link.href = url;
      link.download = `focus_${dadosPagina?.formato || resultado?.formato || "convertido"}.csv`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (falha) {
      setErro(falha.message || "Não foi possível baixar o CSV completo.");
    } finally {
      setBaixando(false);
    }
  }

  if (!resultado && !conversaoId) {
    return (
      <section>
        <h1 className="pagina__titulo">Dados</h1>
        <div className="cartao-vidro">
          <p className="dica">
            Nenhum arquivo convertido ainda. <Link to="/app">Envie um arquivo na aba Início</Link>.
          </p>
        </div>
      </section>
    );
  }

  const colunas = dadosPagina?.colunas || resultado?.colunas || [];
  const linhas = dadosPagina?.linhas || [];
  const totalLinhas = dadosPagina?.total_linhas ?? resultado?.total_linhas ?? 0;
  const totalPaginas = dadosPagina?.total_paginas ?? 1;
  const formato = dadosPagina?.formato || resultado?.formato || "";
  const primeiraLinha = totalLinhas === 0 ? 0 : (pagina - 1) * TAMANHO_PAGINA + 1;
  const ultimaLinha = Math.min((pagina - 1) * TAMANHO_PAGINA + linhas.length, totalLinhas);

  return (
    <section>
      <h1 className="pagina__titulo">Dados</h1>

      <div className="cartao-vidro">
        <div className="dados__topo">
          <p className="dica">
            Formato <strong>{formato.toUpperCase()}</strong>
            {conversaoId
              ? ` · mostrando ${primeiraLinha}–${ultimaLinha} de ${totalLinhas} linhas`
              : ` · prévia de ${linhas.length} de ${totalLinhas} linhas`}
          </p>

          <button
            type="button"
            className="botao botao--pequeno"
            onClick={baixarCsv}
            disabled={!conversaoId || baixando}
          >
            <Download size={15} aria-hidden="true" />
            {baixando ? "Preparando CSV..." : "Baixar CSV completo"}
          </button>
        </div>

        {erro && <p className="erro" role="alert">{erro}</p>}
        {carregando && <p className="dica" role="status">Carregando página...</p>}

        {(!carregando || dadosPagina) && (
          <>
            <div
              className="tabela__rolagem"
              role="region"
              aria-label="Tabela de dados no padrão FOCUS"
              tabIndex={0}
            >
              <table className="tabela">
                <caption className="sr-only">
                  Formato {formato.toUpperCase()}: linhas {primeiraLinha} a {ultimaLinha} de {totalLinhas} no padrão FOCUS
                </caption>
                <thead>
                  <tr>
                    {colunas.map((coluna) => (
                      <th key={coluna} scope="col">{coluna}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((linha, indice) => (
                    <tr key={(pagina - 1) * TAMANHO_PAGINA + indice}>
                      {colunas.map((coluna) => (
                        <td key={coluna}>{formatarCelula(linha[coluna])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {conversaoId && totalPaginas > 1 && (
              <nav className="dados__paginacao" aria-label="Paginação da tabela">
                <button
                  type="button"
                  className="botao botao--pequeno"
                  onClick={() => setEstadoPagina({ conversaoId, pagina: Math.max(1, pagina - 1) })}
                  disabled={pagina <= 1 || carregando}
                >
                  Anterior
                </button>
                <span className="dica">Página {pagina} de {totalPaginas}</span>
                <button
                  type="button"
                  className="botao botao--pequeno"
                  onClick={() => setEstadoPagina({ conversaoId, pagina: Math.min(totalPaginas, pagina + 1) })}
                  disabled={pagina >= totalPaginas || carregando}
                >
                  Próxima
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default Dados;
