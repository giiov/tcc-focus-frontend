import { useEffect, useState } from "react";
import { NavLink, Link, Outlet, useLocation } from "react-router-dom";
import {
  ChartColumn,
  History,
  House,
  Info,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Table,
  UserCircle
} from "lucide-react";
import Logo from "./Logo";
import { supabase } from "../lib/supabase";
import { useAplicarAparencia } from "../contexto/PreferenciasContext";

//cada item do menu vira um link; guardar em lista evita repetir o mesmo bloco seis vezes
//"Icone" começa com letra maiúscula porque o react só trata como componente nomes assim
const ITENS = [
  { caminho: "/app", rotulo: "Início", Icone: House },
  { caminho: "/dados", rotulo: "Dados", Icone: Table },
  { caminho: "/graficos", rotulo: "Gráficos", Icone: ChartColumn },
  { caminho: "/historico", rotulo: "Histórico", Icone: History },
  { caminho: "/assistente", rotulo: "Assistente", Icone: Sparkles },
  { caminho: "/sobre", rotulo: "Sobre", Icone: Info },
];

const TITULOS_PAGINA = {
  "/app": "Início",
  "/dados": "Dados",
  "/graficos": "Gráficos",
  "/historico": "Histórico",
  "/assistente": "Ada",
  "/sobre": "Sobre",
  "/perfil": "Perfil",
};

//o layout é a moldura das páginas internas: sidebar fixa + a página atual ao lado
function Layout() {
  //liga na tag <html> o tema escolhido nas Preferências
  useAplicarAparencia();

  //recolhida guarda se a sidebar mostra só os ícones
  const [recolhida, setRecolhida] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const titulo = TITULOS_PAGINA[pathname];
    document.title = titulo ? `${titulo} | FOCUS Multi-Cloud` : "FOCUS Multi-Cloud";
  }, [pathname]);

  //encerra a sessão só neste navegador; o contexto percebe a mudança e a RotaProtegida
  //manda para o /login sozinha
  async function sair() {
    await supabase.auth.signOut({ scope: "local" });
  }

  return (
    <div className={recolhida ? "layout layout--recolhido" : "layout"}>
      <a href="#conteudo-principal" className="pular-conteudo">
        Pular para o conteúdo principal
      </a>
      <aside className="sidebar">
        <Logo compacto={recolhida} />

        <nav className="menu" aria-label="Menu principal">
          {/*o NavLink sabe se o endereço atual é o dele e avisa pelo isActive
              o "end" faz o Início só ficar ativo em "/", e não em todos os endereços que começam com "/"
              com o texto escondido na sidebar recolhida, o aria-label mantém o nome para leitores de tela*/}
          {ITENS.map(({ caminho, rotulo, Icone }) => (
            <NavLink
              key={caminho}
              to={caminho}
              end={caminho === "/app"}
              aria-label={rotulo}
              title={rotulo}
              className={({ isActive }) =>
                isActive ? "menu__item menu__item--ativo" : "menu__item"
              }
            >
              <span className="menu__quadrado">
                <Icone size={20} aria-hidden="true" />
              </span>
              <span className="menu__rotulo">{rotulo}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__rodape">
          <button
            type="button"
            className="menu__item"
            onClick={() => setRecolhida(!recolhida)}
            aria-expanded={!recolhida}
            aria-label={recolhida ? "Expandir menu" : "Recolher menu"}
            title={recolhida ? "Expandir menu" : "Recolher menu"}
          >
            <span className="menu__quadrado">
              {recolhida ? (
                <PanelLeftOpen size={20} aria-hidden="true" />
              ) : (
                <PanelLeftClose size={20} aria-hidden="true" />
              )}
            </span>
            <span className="menu__rotulo">{recolhida ? "Expandir menu" : "Recolher menu"}</span>
          </button>

          <button type="button" className="menu__item" onClick={sair} aria-label="Sair" title="Sair">
            <span className="menu__quadrado">
              <LogOut size={20} aria-hidden="true" />
            </span>
            <span className="menu__rotulo">Sair</span>
          </button>
        </div>
      </aside>

      {/*o conteúdo tem um cabeçalho com o ícone de perfil flutuando no canto superior direito
          e abaixo o Outlet que renderiza a página atual (Início, Dados, Gráficos...)*/}
      <main id="conteudo-principal" className="conteudo" tabIndex={-1}>
        <div className="conteudo__cabecalho">
          <Link
            to="/perfil"
            className="perfil__botao-icone"
            aria-label="Ir para o perfil"
            title="Perfil"
          >
            <UserCircle size={28} aria-hidden="true" />
            <span>Perfil</span>
          </Link>
        </div>

        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
