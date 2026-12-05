# Calculator — CodeAlpha Task 2

A responsive calculator with a clean standard keypad and a pop-up **fx Signs** scientific menu, built with HTML, CSS, and JavaScript for the **CodeAlpha Frontend Development Internship**.

## How to Use

### 1. Standard Arithmetic
- Enter numbers using the keypad or keyboard (`0–9` and `.`).
- Pick an operator (`+`, `−`, `×`, `÷`, or `^` for exponents) and enter the next number.
- Press `=` (or `Enter`) to compute the result, `DEL` (`Backspace`) to remove the last digit, `+/-` to flip signs, `%` for percentage conversion, or `AC` (`Escape`) to reset everything.

### 2. Function-First Scientific Input (`fx Signs`)
1. Click **fx Signs** in the top-right header to open the scientific functions pop-up.
2. Switch between 'DEG (degrees) and **RAD** (radians) if using trigonometric functions.
3. Click a function such as `sin`, `cos`, `tan`, `ln`, `log`, `√x`, `1/x`, `|x|`, or `10ˣ` first—the display shows the opening function (`sin(`, `cos(`, etc.) ready for your input.
4. Type or click your number (for example, `30`) and press `=` (or another operator) to evaluate the result.
- You can also enter a number first and then click a scientific function, or insert constants like `π` and `e`.

## Features
- **Pop-up Scientific Functions:** `sin`, `cos`, `tan` (with **DEG / RAD** toggle), `ln`, `log`, `√x`, `x²`, `xʸ`, `10ˣ`, `1/x`, `n!`, `|x|`, `π`, and `e`.
- **Standard Arithmetic & Edge Cases:** Handles chained operations, division by zero (`Error`), and floating-point precision cleanup.
- **Keyboard Support:** Supports digits `0–9`, decimal `.`, operators `+`, `-`, `*`, `/`, `^`, `%`, `Enter`/`=`, `Backspace`, and `Escape`.

## Files in This Folder
- `index.html` — Calculator display, **fx Signs** trigger, standard keypad, and scientific pop-up modal.
- `style.css` — Dark theme, responsive grid layout, and pop-up modal styling.
- `script.js` — Function-first pending evaluation, standard arithmetic engine, DEG/RAD trigonometry, and keyboard bindings.
- `README.md` — Project overview and usage instructions.