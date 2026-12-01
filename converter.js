const form = document.getElementById("converter-form");
const modeSelect = document.getElementById("mode");
const valueInput = document.getElementById("value");
const valueLabel = document.getElementById("value-label");
const fieldUnit = document.getElementById("field-unit");
const output = document.getElementById("output");
const outputLabel = document.getElementById("output-label");
const outputState = document.getElementById("output-state");
const result = document.getElementById("result");
const swatch = document.getElementById("swatch");
const card = document.querySelector("main");

// Each mode describes the label, keyboard, and output for that conversion.
const MODES = {
  decimal: {
    label: "Decimal number",
    placeholder: "e.g. 42",
    unit: "DEC",
    inputMode: "numeric",
    maxLength: 20,
    autocapitalize: "off",
    outputLabel: "Binary + hex",
    emptyMessage: "Enter a number",
  },
  hex: {
    label: "Hexadecimal value",
    placeholder: "e.g. 2A or 0x2A",
    unit: "HEX",
    inputMode: "text",
    maxLength: 18,
    autocapitalize: "characters",
    outputLabel: "Decimal + binary",
    emptyMessage: "Enter a hex value",
  },
  color: {
    label: "Hex color",
    placeholder: "e.g. #22D3EE",
    unit: "HEX",
    inputMode: "text",
    maxLength: 7,
    autocapitalize: "characters",
    outputLabel: "RGB color",
    emptyMessage: "Enter a hex color",
  },
};

let pulseTimer = 0;

function groupBinary(binary) {
  const padded = binary.padStart(Math.ceil(binary.length / 4) * 4, "0");
  const groups = [];

  for (let index = 0; index < padded.length; index += 4) {
    groups.push(padded.slice(index, index + 4));
  }

  return groups.join(" ");
}

function createResultLine(label, value) {
  const line = document.createElement("p");
  line.className = "result-line";

  const key = document.createElement("span");
  key.className = "result-key";
  key.textContent = label;

  const text = document.createElement("span");
  text.className = "result-value";
  text.textContent = value;

  line.append(key, " ", text);
  return line;
}

function hideSwatch() {
  swatch.hidden = true;
  swatch.style.background = "";
  swatch.style.boxShadow = "";
}

function showSwatch(color) {
  swatch.hidden = false;
  swatch.style.background = color;
  swatch.style.boxShadow = `0 0 14px ${color}`;
}

function pulseCard() {
  card.classList.remove("is-pulsing");
  void card.offsetWidth; // Force a reflow so the CSS animation can restart.
  card.classList.add("is-pulsing");

  window.clearTimeout(pulseTimer);
  pulseTimer = window.setTimeout(() => {
    card.classList.remove("is-pulsing");
  }, 950);
}

function showError(message) {
  output.classList.remove("is-success");
  output.classList.add("is-error");
  outputState.textContent = "Check";
  result.textContent = message;
  valueInput.setAttribute("aria-invalid", "true");
  hideSwatch();
}

function showSuccess(rows, swatchColor = "") {
  output.classList.remove("is-error");
  output.classList.add("is-success");
  outputState.textContent = "Done";
  valueInput.removeAttribute("aria-invalid");
  result.replaceChildren(
    ...rows.map(([label, value]) => createResultLine(label, value))
  );

  if (swatchColor) {
    showSwatch(swatchColor);
  } else {
    hideSwatch();
  }

  pulseCard();

  // Tell the background rain that a conversion succeeded without coupling the
  // two files together.
  document.dispatchEvent(
    new CustomEvent("binary:converted", {
      detail: { mode: modeSelect.value, rows },
    })
  );
}

function resetOutput() {
  output.classList.remove("is-success", "is-error");
  outputState.textContent = "Idle";
  result.textContent = "Waiting for input";
  valueInput.removeAttribute("aria-invalid");
  hideSwatch();
}

function applyMode(mode) {
  const config = MODES[mode] ?? MODES.decimal;

  valueLabel.textContent = config.label;
  valueInput.placeholder = config.placeholder;
  valueInput.inputMode = config.inputMode;
  valueInput.maxLength = config.maxLength;
  valueInput.autocapitalize = config.autocapitalize;
  valueInput.value = "";
  fieldUnit.textContent = config.unit;
  outputLabel.textContent = config.outputLabel;
  resetOutput();
}

function convertDecimal(raw) {
  if (raw.startsWith("-")) {
    showError("Use 0 or greater");
    return;
  }

  if (raw.includes(".")) {
    showError("Whole numbers only");
    return;
  }

  if (!/^\d+$/.test(raw)) {
    showError("Digits only");
    return;
  }

  if (raw.length > 20) {
    showError("Up to 20 digits");
    return;
  }

  const value = BigInt(raw);
  const binary = groupBinary(value.toString(2));
  const hex = `0x${value.toString(16).toUpperCase()}`;
  showSuccess([
    ["BIN", binary],
    ["HEX", hex],
  ]);
}

function convertHex(raw) {
  if (raw.startsWith("-")) {
    showError("Use 0 or greater");
    return;
  }

  const match = raw.match(/^(?:0x)?([0-9a-f]+)$/i);

  if (!match) {
    showError("Use 0–9 and A–F");
    return;
  }

  if (match[1].length > 16) {
    showError("Up to 16 hex digits");
    return;
  }

  const value = BigInt(`0x${match[1]}`);

  showSuccess([
    ["DEC", value.toString(10)],
    ["BIN", groupBinary(value.toString(2))],
  ]);
}

function convertColor(raw) {
  const match = raw.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);

  if (!match) {
    showError("Use #RGB or #RRGGBB");
    return;
  }

  let hex = match[1].toUpperCase();

  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((character) => character + character)
      .join("");
  }

  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);

  showSuccess(
    [
      ["RGB", `rgb(${red}, ${green}, ${blue})`],
      ["HEX", `#${hex}`],
    ],
    `#${hex}`
  );
}

function convert() {
  const mode = modeSelect.value;
  const config = MODES[mode] ?? MODES.decimal;
  const raw = valueInput.value.trim();

  if (raw === "") {
    showError(config.emptyMessage);
    return;
  }

  if (mode === "hex") {
    convertHex(raw);
  } else if (mode === "color") {
    convertColor(raw);
  } else {
    convertDecimal(raw);
  }
}

form.addEventListener("submit", function (event) {
  // A form submit covers both clicking the button and pressing Enter.
  event.preventDefault();
  convert();
});

modeSelect.addEventListener("change", function () {
  applyMode(modeSelect.value);
});

applyMode(modeSelect.value);
