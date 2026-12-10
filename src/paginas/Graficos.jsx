import { useId, useState } from "react";
import { Info } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  LabelList,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from "recharts";
import { usePreferencias } from "../contexto/PreferenciasContext";
import { Link } from "react-router-dom";

//cores do tema, usadas em ordem nos gráficos que têm várias fatias ou barras
const PALETA = [
  "var(--grafico-cor-1)",
  "var(--grafico-cor-2)",
  "var(--grafico-cor-3)",
  "var(--grafico-cor-4)",
  "var(--grafico-cor-5)",
  "var(--grafico-cor-6)",
  "var(--grafico-cor-7)",
  "var(--grafico-cor-8)",
];

const CORES_CATEGORIA = {
  Compute: "var(--grafico-cor-1)",
  Storage: "var(--grafico-cor-2)",
  Databases: "var(--grafico-cor-3)",
  Networking: "var(--grafico-cor-4)",
  Analytics: "var(--grafico-cor-5)",
  "AI and Machine Learning": "var(--grafico-cor-6)",
  "Management and Governance": "var(--grafico-cor-7)",
  Other: "var(--grafico-cor-8)",
};

function corDaCategoria(nome) {
  if (CORES_CATEGORIA[nome]) return CORES_CATEGORIA[nome];
  const codigo = [...String(nome)].reduce((total, caractere) => total + caractere.codePointAt(0), 0);
  return PALETA[codigo % PALETA.length];
}

//estilo da caixinha que aparece ao passar o mouse: fundo escuro e texto branco para dar para ler
const estiloTooltip = {
  background: "var(--grafico-tooltip-fundo)",
  border: "1px solid var(--grafico-tooltip-borda)",
  borderRadius: 8,
  color: "var(--grafico-tooltip-texto)",
};

//props repetidas em todo Tooltip, guardadas aqui para não copiar 8 vezes
//cursor muda o bloco cinza que aparece atrás da barra quando o mouse passa
const propsTooltip = {
  contentStyle: estiloTooltip,
  itemStyle: { color: "var(--grafico-tooltip-texto)" },
  labelStyle: { color: "var(--grafico-tooltip-texto)" },
  cursor: { fill: "var(--grafico-fundo)" },
  formatter: (valor) => [formatar(Number(valor) || 0), "Custo"],
};

//converte o formato do backend ({rotulos: [...], valores: [...]}) no formato do recharts (lista de objetos)
//se o backend mandou null (coluna ausente no csv), devolve lista vazia, e a tela mostra "sem dados"
function paraLista(grafico) {
  if (!grafico) return [];
  return grafico.rotulos.map((nome, i) => ({
    nome,
    nomeCompleto: grafico.rotulos_completos?.[i],
    valor: grafico.valores[i],
  }));
}

//formata número no padrão brasileiro: 1234.5 vira "1.234,50"
function formatar(numero, moeda) {
  const texto = Number(numero || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return moeda ? `${moeda} ${texto}` : texto;
}

//encurta identificadores longos de nuvem (ex: OCIDs da Oracle, ARNs da AWS) para caber na legenda sem sobrepor
function encurtarNomeRecurso(nome) {
  if (!nome || typeof nome !== "string") return "-";
  if (nome.length <= 18) return nome;

  // Se tiver barra ou dois pontos, pega o último segmento
  const partesBarra = nome.split(/[/:]/);
  const ultimoSegmento = partesBarra[partesBarra.length - 1];
  if (ultimoSegmento && ultimoSegmento !== nome && ultimoSegmento.length >= 3 && ultimoSegmento.length <= 22) {
    return ultimoSegmento;
  }

  // Se tiver pontos (ex: OCID), pega o último segmento se for curto e representativo
  const partesPonto = nome.split(".");
  const ultimoPonto = partesPonto[partesPonto.length - 1];
  if (ultimoPonto && ultimoPonto !== nome && ultimoPonto.length >= 3 && ultimoPonto.length <= 22) {
    return ultimoPonto;
  }

  // Fallback: início...fim (ex: ocid1.in...pute001)
  return `${nome.slice(0, 8)}...${nome.slice(-8)}`;
}

//cartão padrão de gráfico: se não houver dados suficientes, mostra um aviso em vez de um gráfico vazio
//"minimo" é quantos pontos o gráfico precisa para fazer sentido (área precisa de 2 dias, radar de 3 tags)
function CartaoGrafico({ titulo, resumo, info, dados, moeda, minimo = 1, classe = "", semDadosTexto, children }) {
  const [infoAberta, setInfoAberta] = useState(false);
  const { preferencias } = usePreferencias();
  const infoVisivel = Boolean(info && (infoAberta || preferencias.graficosAcessiveis));
  const tituloId = useId();
  const resumoId = useId();
  const infoId = useId();
  const descricaoAcessivel = [
    resumoId,
    infoVisivel ? infoId : null,
  ].filter(Boolean).join(" ");

  function aoPressionarTecla(evento) {
    if (evento.key === "Escape" && infoAberta) {
      setInfoAberta(false);
    }
  }

  return (
    <section
      className={`cartao-vidro ${classe}`}
      aria-labelledby={tituloId}
      aria-describedby={descricaoAcessivel}
      onKeyDown={aoPressionarTecla}
    >
      <div className="grafico__cabecalho">
        <h2 id={tituloId}>{titulo}</h2>
        {info && (
          <button
            type="button"
            className="grafico__info-botao"
            aria-expanded={infoVisivel}
            aria-controls={infoId}
            aria-label={`O que mostra o gráfico ${titulo}`}
            title="O que mostra este gráfico?"
            onClick={() => setInfoAberta((aberta) => !aberta)}
          >
            <Info size={15} aria-hidden="true" />
          </button>
        )}
      </div>

      {infoVisivel && (
        <p id={infoId} className="grafico__info-painel">
          {info}
        </p>
      )}

      <p id={resumoId} className="grafico__resumo">
        {resumo}
      </p>

      {dados.length >= minimo ? (
        <div
          className="grafico__visual"
          role="group"
          aria-label={`Gráfico: ${titulo}`}
          aria-describedby={descricaoAcessivel}
        >
          {children}
        </div>
      ) : (
        <p className="dica">
          {semDadosTexto || "Sem dados suficientes neste arquivo para este gráfico."}
        </p>
      )}

      {preferencias.graficosAcessiveis && dados.length >= minimo && (
        <div className="tabela-grafico__rolagem">
          <table className="tabela">
            <caption>{titulo}: dados do gráfico</caption>
            <thead>
              <tr>
                <th scope="col">Categoria</th>
                <th scope="col">Valor</th>
              </tr>
            </thead>
            <tbody>
              {dados.map((item, i) => (
                <tr key={i}>
                  <td>{item.nomeCompleto || item.nome || item.name}</td>
                  <td>{formatar(item.valor, moeda)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}


//como desenhar cada retângulo do treemap: cor da paleta, nome completo com quebra automática de linha
//o recharts chama esta função uma vez por retângulo e entrega posição, tamanho, valor e nome
function CelulaTreemap({
  x, y, width, height, index, name, depth, value, payload,
  mostrarValor = false,
  moeda,
}) {
  //depth 0 é o retângulo "raiz" que envolve todos; não desenhamos esse
  if (depth === 0 || !width || !height) return null;

  const valor = value ?? payload?.valor ?? 0;
  const cor = PALETA[index % PALETA.length];
  //em blocos menores ou mais estreitos, reduzimos a fonte para exibir o nome completo
  const tamanhoFonte =
    width < 75 || height < 40
      ? "var(--grafico-fonte-pequena)"
      : width < 120
        ? "var(--grafico-fonte)"
        : "calc(var(--grafico-fonte) * 1.1)";

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        tabIndex={0}
        role="img"
        aria-label={name ? `${name}: ${formatar(valor)}` : "Recurso"}
        fill={cor}
        stroke="var(--cor-borda)"
        strokeWidth={2}
        rx={4}
      >
        <title>{name ? `${name}: ${formatar(valor)}` : ""}</title>
      </rect>

      {/* foreignObject permite quebra de linha automática (word-break), garantindo que todos os nomes apareçam por inteiro */}
      {width > 16 && height > 16 && (
        <foreignObject
          x={x + 5}
          y={y + 5}
          width={Math.max(0, width - 10)}
          height={Math.max(0, height - 10)}
          style={{ overflow: "hidden", pointerEvents: "none" }}
        >
          <div
            xmlns="http://www.w3.org/1999/xhtml"
            style={{
              width: "100%",
              height: "100%",
              color: "var(--grafico-texto-interno)",
              fontSize: `${tamanhoFonte}px`,
              fontWeight: 600,
              lineHeight: 1.22,
              wordBreak: "break-word",
              overflowWrap: "anywhere",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-start",
              alignItems: "flex-start",
              overflow: "hidden",
              textShadow: "0 1px 3px rgba(0, 0, 0, 0.7)",
            }}
          >
            {name}

            {mostrarValor && width > 90 && height > 48 && (
              <div
                style={{
                  fontSize: "var(--grafico-fonte-pequena)",
                  marginTop: "0.25rem",
                  lineHeight: "var(--grafico-linha)",
                }}
              >
                {formatar(valor, moeda)}
              </div>
            )}
          </div>
        </foreignObject>
      )}
    </g>
  );
}

function Graficos({ resultado }) {
  const { preferencias } = usePreferencias();
  const graficosAcessiveis = preferencias.graficosAcessiveis;

  //sem arquivo enviado, resultado é null; o aviso vem antes para não quebrar o código de baixo
  if (!resultado) {
    return (
      <section>
        <h1 className="pagina__titulo">Gráficos</h1>
        <div className="cartao-vidro">
          <p className="dica">
            Nenhum arquivo convertido ainda. <Link to="/app">Envie um arquivo na aba Início</Link>.
          </p>
        </div>
      </section>
    );
  }

  const g = resultado.graficos;
  const r = g.resumo;

  //prepara cada lista uma vez, aqui em cima, para o JSX de baixo ficar limpo
  const porServico = paraLista(g.custo_por_servico);
  const porDia = paraLista(g.custo_por_dia);
  const porCategoria = paraLista(g.custo_por_categoria);
  const porCobranca = paraLista(g.custo_por_tipo_cobranca);
  const porTipoRecurso = paraLista(g.custo_por_tipo_recurso);
  const porTag = paraLista(g.custo_por_tag);

  //o treemap procura o texto na chave "name", por isso renomeamos nome para name
  const tiposTreemap = porTipoRecurso.map((d) => ({ name: d.nome, valor: d.valor }));

  //Mantemos a ordem definida no backend (Lista, Contratado, Cobrado, Efetivo).
  //cada item recebe uma cor (fill), que é como o funil sabe pintar cada fatia
  const funil = paraLista(g.tipos_de_custo)
    .filter((d) => d.valor > 0)
    .map((d, i) => ({
      ...d,
      rotulo: `${d.nome} (${formatar(d.valor, r?.moeda)})`,
      fill: PALETA[i % PALETA.length],
    }));

  //barras radiais: cada barra precisa de "name" encurtado (para a legenda) e "fill" (a cor)
  const recursos = paraLista(g.top_recursos).map((d, i) => ({
    nomeCompleto: d.nomeCompleto || d.nome,
    name: encurtarNomeRecurso(d.nome),
    valor: d.valor,
    fill: PALETA[i % PALETA.length],
  }));
  const funilInformativo = funil.length >= 2 && new Set(funil.map((d) => d.valor)).size > 1;

  return (
    <section>
      <h1 className="pagina__titulo">Gráficos</h1>

      {/*cartões de resumo: os números mais importantes antes de qualquer gráfico*/}
      {r && (
        <div className="resumo">
          <div className="cartao-vidro">
            <span className="resumo__rotulo">Custo total</span>
            <strong className="resumo__numero">
              {r.multiplas_moedas ? "Valores em múltiplas moedas" : formatar(r.custo_total, r.moeda)}
            </strong>
          </div>
          <div className="cartao-vidro">
            <span className="resumo__rotulo">Serviços utilizados</span>
            <strong className="resumo__numero">{r.qtd_servicos}</strong>
          </div>
          <div className="cartao-vidro">
            <span className="resumo__rotulo">Serviço mais caro</span>
            <strong className="resumo__numero">{r.servico_mais_caro ?? "-"}</strong>
          </div>
          <div className="cartao-vidro">
            <span className="resumo__rotulo">Créditos</span>
            <strong className="resumo__numero">{formatar(r.creditos, r.moeda)}</strong>
          </div>
        </div>
      )}

      {r?.multiplas_moedas && (
        <p className="dica" role="status">
          Este arquivo contém mais de uma moeda. Os valores agregados dos gráficos não devem ser comparados como um total financeiro.
        </p>
      )}

      <div className="graficos__grade">
        {/*1. barras verticais: custo por serviço (o que você já tinha)*/}
        <CartaoGrafico
          titulo="Custo por serviço (EffectiveCost)"
          resumo="Compara o custo efetivo amortizado entre os serviços de nuvem no período."
          info="Mostra quanto cada serviço de nuvem custou no período. Ajuda a identificar rapidamente quais serviços concentram a maior parte dos gastos para priorizar análises e otimizações."
          dados={porServico}
          moeda={r?.moeda}
          classe="graficos__largo"
        >
          <ResponsiveContainer width="100%" height={350}>
            <BarChart accessibilityLayer data={porServico} margin={{ top: 30, right: 20, left: 15, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--grafico-grade)" />
              <XAxis dataKey="nome" stroke="var(--cor-texto)" interval={0} angle={-23} textAnchor="end" height={90} tick={{ fill: "var(--cor-texto)", fontSize: 11 }} />
              <YAxis
                stroke="var(--cor-texto)"
                width={80}
                domain={[(dataMin) => Math.min(0, dataMin * 1.15), (dataMax) => Math.max(0, dataMax * 1.15)]}
                tick={{
                  fill: "var(--cor-texto)",
                  fontSize: 11,
                }}
                tickFormatter={(v) => formatar(v)}
              />
              <Tooltip {...propsTooltip} />
              <Bar dataKey="valor" name="Custo" fill="var(--grafico-cor-1)" maxBarSize={48} radius={[6, 6, 0, 0]}>
                {graficosAcessiveis && (
                  <LabelList
                    dataKey="valor"
                    position="top"
                    formatter={(valor) => formatar(valor, r?.moeda)}
                    style={{ fill: "var(--cor-texto)", fontSize: "var(--grafico-fonte)" }}
                  />
                )}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CartaoGrafico>

        {/*2. área com degradê: evolução por dia (precisa de pelo menos 2 dias para formar uma linha)*/}
        <CartaoGrafico
          titulo="Custo por dia (EffectiveCost)"
          resumo="Apresenta como o custo efetivo amortizado mudou a cada dia."
          info="Exibe a evolução diária dos custos ao longo do tempo. Ajuda a detectar picos inesperados, mudanças de consumo ou o impacto de alterações feitas no ambiente."
          dados={porDia}
          moeda={r?.moeda}
          minimo={2}
          classe="graficos__largo"
        >
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart accessibilityLayer data={porDia} margin={{ top: 15, right: 20, left: 15, bottom: 10 }}>
              {/*defs guarda o degradê; o Area o usa pelo id com fill="url(#degrade)"*/}
              <defs>
                <linearGradient id="degrade" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--grafico-cor-1)" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="var(--grafico-cor-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--grafico-grade)" />
              <XAxis dataKey="nome" stroke="var(--cor-texto)" tick={{ fill: "var(--cor-texto)", fontSize: 11 }} />
              <YAxis stroke="var(--cor-texto)" width={80} tick={{ fill: "var(--cor-texto)", fontSize: 11 }} tickFormatter={(v) => formatar(v)} />
              <Tooltip {...propsTooltip} />
              {/*monotone deixa a linha curva e suave, em vez de pontiaguda*/}
              <Area
                type="linear"
                dataKey="valor"
                name="Custo"
                stroke="var(--grafico-cor-2)"
                strokeWidth={2}
                fill="url(#degrade)"
                dot={graficosAcessiveis ? { r: 4 } : false}
              >
                {graficosAcessiveis && (
                  <LabelList
                    dataKey="valor"
                    position="top"
                    formatter={(valor) => formatar(valor, r?.moeda)}
                    style={{ fill: "var(--cor-texto)", fontSize: "var(--grafico-fonte-pequena)" }}
                  />
                )}
              </Area>
            </AreaChart>
          </ResponsiveContainer>
        </CartaoGrafico>

        {/*3. rosca: proporção por categoria (é um PieChart com innerRadius, o "buraco" do meio)*/}
        <CartaoGrafico
          titulo="Custo por categoria de serviço (EffectiveCost)"
          resumo="Compara categorias de uso com custo positivo; valores zero ou negativos não aparecem nesta rosca."
          info="Agrupa os gastos por categoria (como computação, armazenamento ou rede) no padrão FOCUS. Facilita entender qual tipo de infraestrutura pesa mais no orçamento entre diferentes provedores."
          dados={porCategoria}
          moeda={r?.moeda}
          semDadosTexto={resultado.formato === "gcp" ? "Este provedor não informa categorias de serviço neste formato de arquivo." : undefined}
        >
          <ResponsiveContainer
            width="100%"
            height={graficosAcessiveis ? 390 : 320}
          >
            <PieChart accessibilityLayer margin={{ top: 10, bottom: 20 }}>
              <Pie
                data={porCategoria}
                dataKey="valor"
                nameKey="nome"
                cx="50%"
                cy="45%"
                innerRadius={55}
                outerRadius={88}
                paddingAngle={3}
              >
                {/*Cell pinta cada fatia com uma cor da paleta*/}
                {porCategoria.map((_, i) => (
                  <Cell key={i} fill={corDaCategoria(porCategoria[i].nome)} stroke="none" />
                ))}
              </Pie>
              <Tooltip {...propsTooltip} />
              <Legend
                verticalAlign="bottom"
                align="center"
                iconSize={10}
                formatter={(nome) => {
                  const item = porCategoria.find((d) => d.nome === nome);
                  return graficosAcessiveis && item
                    ? `${nome} — ${formatar(item.valor, r?.moeda)}`
                    : nome;
                }}
                wrapperStyle={{
                  color: "var(--cor-texto)",
                  fontSize: "var(--grafico-fonte)",
                  lineHeight: "var(--grafico-linha)",
                  paddingTop: "10px",
                  width: "100%",
                  maxWidth: "100%",
                  overflow: "visible",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </CartaoGrafico>

        {/*4. barras horizontais: tipo de cobrança; créditos (negativos) ficam em rosa*/}
        <CartaoGrafico
          titulo="Custo por tipo de cobrança"
          resumo="Compara custos por tipo de cobrança, incluindo créditos e descontos."
          info="Separa os valores pela natureza da cobrança (uso, compras de compromisso, impostos e créditos/descontos). Ajuda a diferenciar o consumo real de ajustes financeiros e descontos."
          dados={porCobranca}
          moeda={r?.moeda}
          minimo={2}
        >
          <ResponsiveContainer width="100%" height={320}>
            {/*layout="vertical" é o que deita as barras; por isso o XAxis vira número e o YAxis vira categoria*/}
            <BarChart accessibilityLayer data={porCobranca} layout="vertical" margin={{ top: 15, right: 30, left: 15, bottom: 15 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--grafico-grade)" />
              <XAxis type="number" stroke="var(--cor-texto)" tick={{ fill: "var(--cor-texto)", fontSize: 11 }} tickFormatter={(v) => formatar(v)} />
              <YAxis type="category" dataKey="nome" stroke="var(--cor-texto)" width={110} tick={{ fill: "var(--cor-texto)", fontSize: 12 }} />
              <Tooltip {...propsTooltip} />
              <Bar dataKey="valor" name="Custo" maxBarSize={36} radius={[0, 6, 6, 0]}>
                {porCobranca.map((d, i) => (
                  <Cell key={i} fill={d.valor < 0 ? "var(--grafico-cor-negativo)" : "var(--grafico-cor-1)"} />
                ))}

                {graficosAcessiveis && (
                  <LabelList
                    dataKey="valor"
                    position="right"
                    formatter={(valor) => formatar(valor, r?.moeda)}
                    style={{ fill: "var(--cor-texto)", fontSize: "var(--grafico-fonte-pequena)" }}
                  />
                )}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CartaoGrafico>

        {/*5. funil: do preço de tabela até o valor efetivamente pago*/}
        {funilInformativo && <CartaoGrafico
          titulo="Preço de lista até o valor efetivo"
          resumo="Mostra a redução de preço desde o valor de lista até o valor efetivo."
          info="Compara o preço cheio de tabela com o valor contratado, faturado e efetivo. Mostra o quanto descontos, contratos e compromissos reduziram o custo final."
          dados={funil}
          moeda={r?.moeda}
          minimo={2}
        >
          <ResponsiveContainer width="100%" height={320}>
            <FunnelChart accessibilityLayer margin={{ top: 20, right: 150, bottom: 20, left: 20 }}>
              <Tooltip {...propsTooltip} />
              <Funnel dataKey="valor" nameKey="nome" data={funil} neckWidth={60} isAnimationActive>
                {/*LabelList escreve o nome dentro de cada fatia do funil*/}
                <LabelList position="right" dataKey="rotulo" fill="var(--cor-texto)" stroke="none" style={{ fill: "var(--cor-texto)", fontSize: "var(--grafico-fonte)", fontWeight: 500 }} />
              </Funnel>
            </FunnelChart>
          </ResponsiveContainer>
        </CartaoGrafico>}

        {/*6. treemap: cada retângulo é um tipo de recurso, e o tamanho é proporcional ao gasto*/}
        {/*minimo={2}: com um retângulo só o treemap vira um bloco gigante, então pedimos pelo menos 2*/}
        <CartaoGrafico
          titulo="Custo por tipo de recurso (EffectiveCost)"
          resumo="Compara tipos de recurso com EffectiveCost positivo; valores zero ou negativos não aparecem neste treemap."
          info="Apresenta a proporção de gastos por tipo específico de recurso (como máquinas virtuais, bancos ou volumes). Ajuda a localizar quais tipos de recurso geram mais despesa."
          dados={tiposTreemap}
          moeda={r?.moeda}
          minimo={2}
          semDadosTexto={["aws", "gcp"].includes(resultado.formato) ? "Este provedor não informa o tipo de recurso neste formato de arquivo." : undefined}
        >
          <ResponsiveContainer width="100%" height={360}>
            <Treemap
              data={tiposTreemap}
              dataKey="valor"
              content={
                <CelulaTreemap
                  mostrarValor={graficosAcessiveis}
                  moeda={r?.moeda}
                />
              }
            >
              <Tooltip {...propsTooltip} />
            </Treemap>
          </ResponsiveContainer>
        </CartaoGrafico>

        {/*7. barras radiais: os 5 recursos mais caros*/}
        <CartaoGrafico
          titulo="Top 5 recursos mais caros (EffectiveCost)"
          resumo="Destaca os cinco recursos individuais de maior custo."
          info="Lista os cinco recursos individuais com maior custo no arquivo. É útil para investigar instâncias ou recursos específicos que estão puxando a fatura para cima."
          dados={recursos}
          moeda={r?.moeda}
          semDadosTexto={resultado.formato === "gcp" ? "Este formato de exportação não inclui o identificador do recurso." : undefined}
        >
          <ResponsiveContainer width="100%" height={320}>
            <RadialBarChart accessibilityLayer cx="28%" cy="50%" innerRadius="20%" outerRadius="85%" barSize={12} data={recursos}>
              <RadialBar dataKey="valor" background={{ fill: "var(--grafico-fundo)" }} cornerRadius={6} />
              <Tooltip
                {...propsTooltip}
                formatter={(valor, _name, entry) => [
                  formatar(Number(valor) || 0),
                  entry?.payload?.nomeCompleto || entry?.payload?.name || "Custo",
                ]}
              />
              <Legend
                layout="vertical"
                verticalAlign="middle"
                align="right"
                iconSize={10}
                wrapperStyle={{
                  color: "var(--cor-texto)",
                  fontSize: "1rem",
                  lineHeight: "var(--esp-linha)",
                  width: "45%",
                  maxWidth: "none",
                  paddingLeft: "8px",
                  overflow: "visible",
                  whiteSpace: "normal",
                }}
                formatter={(value, entry) => {
                  const completo = entry?.payload?.nomeCompleto || value;
                  const valorFormatado = formatar(entry?.payload?.valor || 0, r?.moeda);

                  return (
                    <span
                      title={completo}
                      style={{
                        color: "var(--cor-texto)",
                        display: "block",
                        width: "100%",
                        fontSize: "1rem",
                        lineHeight: "var(--esp-linha)",
                        letterSpacing: "var(--esp-letra)",
                        wordSpacing: "var(--esp-palavra)",
                        whiteSpace: "normal",
                        overflowWrap: "anywhere",
                        wordBreak: "break-word",
                      }}
                    >
                      {graficosAcessiveis
                        ? `${completo} — ${valorFormatado}`
                        : value}
                    </span>
                  );
                }}
              />
            </RadialBarChart>
          </ResponsiveContainer>
        </CartaoGrafico>

        {/*8. radar: gasto por valor de tag; com menos de 3 tags o radar vira uma linha reta, então exigimos 3*/}
        <CartaoGrafico
          titulo={`Custo por tag (EffectiveCost)${g.custo_por_tag ? ` (${g.custo_por_tag.chave})` : ""}`}
          resumo="Distribui os custos conforme os valores da tag selecionada."
          info="Mostra a distribuição dos custos pelos valores de uma tag de alocação (como projeto, ambiente ou equipe). Ajuda no rateio de gastos e na visibilidade financeira entre áreas."
          dados={porTag}
          moeda={r?.moeda}
          minimo={3}
        >
          <ResponsiveContainer width="100%" height={320}>
            <RadarChart accessibilityLayer data={porTag} outerRadius="65%" margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
              <PolarGrid stroke="var(--grafico-grade)" />
              <PolarAngleAxis dataKey="nome" tick={{ fill: "var(--cor-texto)", fontSize: "var(--grafico-fonte)" }} />
              <Tooltip {...propsTooltip} />
              <Radar dataKey="valor" name="Custo" stroke="var(--grafico-cor-2)" fill="var(--grafico-cor-1)" fillOpacity={0.5} />
            </RadarChart>
          </ResponsiveContainer>
          {graficosAcessiveis && (
            <ul className="grafico__lista-valores">
              {porTag.map((item, i) => (
                <li key={i}>
                  <span>{item.nome}</span>
                  <strong>{formatar(item.valor, r?.moeda)}</strong>
                </li>
              ))}
            </ul>
          )}
        </CartaoGrafico>
      </div>
    </section>
  );
}

export default Graficos;
