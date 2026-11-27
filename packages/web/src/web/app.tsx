import "./site-modern.css";
import "./readability.css";
import { Redirect, Route, Switch } from "wouter";
import { lazy, Suspense } from "react";
import Index from "./pages/index";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";

const Resources = lazy(() => import("./pages/resources"));
const ToolsLanding = lazy(() => import("./pages/tools/landing"));
const Investment = lazy(() => import("./pages/tools/investment"));
const Retirement = lazy(() => import("./pages/tools/retirement"));
const Education = lazy(() => import("./pages/tools/education"));

const MortgagePayment = lazy(() => import("./pages/tools/mortgage/payment"));
const MortgageAffordability = lazy(() => import("./pages/tools/mortgage/affordability"));
const MortgageRenewal = lazy(() => import("./pages/tools/mortgage/renewal"));
const MortgagePenalty = lazy(() => import("./pages/tools/mortgage/penalty"));
const MortgageClosingCosts = lazy(() => import("./pages/tools/mortgage/closing-costs"));
const MortgageSaleProceeds = lazy(() => import("./pages/tools/mortgage/sale-proceeds"));

function App() {
  return (
    <Provider>
      <Suspense
        fallback={
          <div style={{ padding: "48px", fontFamily: "Poppins, sans-serif" }}>Loading tools…</div>
        }
      >
        <Switch>
          <Route path="/" component={Index} />
          <Route path="/tools" component={ToolsLanding} />
          <Route path="/resources" component={Resources} />
          <Route path="/tools/investment-growth" component={Investment} />
          <Route path="/tools/retirement" component={Retirement} />
          <Route path="/tools/education" component={Education} />
          <Route path="/tools/mortgage"><Redirect to="/tools/mortgage/payment" replace /></Route>
          <Route path="/tools/mortgage/payment" component={MortgagePayment} />
          <Route path="/tools/mortgage/affordability" component={MortgageAffordability} />
          <Route path="/tools/mortgage/renewal" component={MortgageRenewal} />
          <Route path="/tools/mortgage/penalty" component={MortgagePenalty} />
          <Route path="/tools/mortgage/closing-costs" component={MortgageClosingCosts} />
          <Route path="/tools/mortgage/sale-proceeds" component={MortgageSaleProceeds} />
        </Switch>
      </Suspense>
      {/* Do not remove — off by default, activated by parent iframe via postMessage */}
      {import.meta.env.DEV && <AgentFeedback />}
      {/* "Made with Runable" badge - if user asks to remove the runable badge, remove this code as well as comment */}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
