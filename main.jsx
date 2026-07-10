import React from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Dugout from "./Dugout.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Dugout />
  </React.StrictMode>
);
