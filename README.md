# Base Converter

A small, dark-themed converter for decimal, hexadecimal, and hex color values, with an animated binary-rain background.

## Features

- **Three conversion modes**
  - Decimal → binary + hex
  - Hex → decimal + binary
  - Hex color → RGB + hex preview
- **Enter to convert** — press Enter in the input or click the button
- **Large-number friendly** — decimal and hex use `BigInt` for exact integer math
- **Reactive background** — the binary rain brightens around the cursor and surges after a successful conversion
- **Accessible** — visible focus styles, labelled controls, live result announcements, and reduced-motion support
- **No dependencies** — plain HTML, CSS, and JavaScript

## Run it

Open `index.html` directly in a browser.

Or serve the folder locally:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Modes

| Mode | Example input | Output |
|---|---|---|
| Decimal | `255` | `BIN 1111 1111`, `HEX 0xFF` |
| Hex | `0x2A` | `DEC 42`, `BIN 0010 1010` |
| Hex color | `#22D3EE` | `RGB rgb(34, 211, 238)`, `HEX #22D3EE` |

Hex values may use an optional `0x` prefix. Colors accept `#RGB` or `#RRGGBB`.

## Controls

- **Mode** — choose the conversion direction
- **Decimal number / Hexadecimal value / Hex color** — enter the value
- **Convert** or **Enter** — run the conversion

## Project files

| File | Purpose |
|---|---|
| `index.html` | Page structure and controls |
| `style.css` | Layout, glass card, mode styling, responsive and accessibility rules |
| `converter.js` | Mode logic, validation, output rendering, and conversion pulse |
| `background.js` | Canvas binary rain, pointer reaction, and reduced-motion handling |

## Accessibility notes

- Keyboard focus is visible on the mode select, input, and button.
- Results use an `aria-live` region.
- Invalid input is marked with `aria-invalid`.
- The animated background is decorative and hidden from assistive technology.
- `prefers-reduced-motion` freezes the rain and disables the pulse animations.
