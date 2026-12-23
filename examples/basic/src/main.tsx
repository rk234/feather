import "./style.css";
import { render } from "feather";
import { App } from "./App.tsx";

render(<App />, document.getElementById("app")!, {
  debug: true,
});
