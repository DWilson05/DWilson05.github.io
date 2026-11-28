"use strict";

const metersPerUnit = { m: 1, cm: 0.01, ft: 0.3048, in: 0.0254 };
const format = new Intl.NumberFormat("en", { maximumSignificantDigits: 7 });
const form = document.querySelector("form");
const amount = document.querySelector("#amount");
const from = document.querySelector("#from");
const to = document.querySelector("#to");
const result = document.querySelector("output");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const converted = amount.valueAsNumber * (metersPerUnit[from.value] / metersPerUnit[to.value]);
  result.textContent = Number.isFinite(converted)
    ? format.format(converted) + " " + to.value
    : "That result is too large. Try a smaller length.";
});

form.addEventListener("input", () => {
  result.textContent = "";
});

form.requestSubmit();
