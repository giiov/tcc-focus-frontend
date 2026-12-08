import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./contexto/AuthContext.jsx";
import { PreferenciasProvider } from "./contexto/PreferenciasContext.jsx";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "./estilos/index.css";
import App from "./App.jsx";

//o BrowserRouter precisa envolver o App inteiro para as rotas e os links funcionarem
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PreferenciasProvider>
          <App />
        </PreferenciasProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);