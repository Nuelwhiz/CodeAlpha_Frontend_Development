document.addEventListener('DOMContentLoaded', () => {
  const expressionEl = document.getElementById('expression');
  const outputEl = document.getElementById('output');
  const keypad = document.querySelector('.keypad');

  const openSciBtn = document.getElementById('openSciBtn');
  const sciPopup = document.getElementById('sciPopup');
  const closeSciBtn = document.getElementById('closeSciBtn');
  const doneSciBtn = document.getElementById('doneSciBtn');
  const angleModeBtn = document.getElementById('angleModeBtn');
  const sciGrid = document.getElementById('sciGrid');

  let currentInput = '0';
  let previousInput = null;
  let operator = null;
  let pendingUnary = null; // Stores function chosen before typing the number, e.g., 'sin'
  let shouldResetScreen = false;
  let isDegreeMode = true;

  const operatorSymbols = {
    '/': '÷',
    '*': '×',
    '-': '−',
    '+': '+',
    '^': '^'
  };

  const unaryLabels = {
    sin: 'sin',
    cos: 'cos',
    tan: 'tan',
    ln: 'ln',
    log: 'log',
    sqrt: '√',
    sq: 'sq',
    inv: '1/',
    fact: 'fact',
    abs: 'abs',
    exp10: '10^'
  };

  function openSciPopup() {
    if (!sciPopup) return;
    sciPopup.hidden = false;
    closeSciBtn?.focus();
  }

  function closeSciPopup() {
    if (!sciPopup) return;
    sciPopup.hidden = true;
    openSciBtn?.focus();
  }

  function cleanFloat(num) {
    if (!Number.isFinite(num)) return 'Error';
    if (Math.abs(num) < 1e-12) return '0';
    return String(Number(num.toPrecision(12)));
  }

  function formatNumber(valueStr) {
    if (valueStr === 'Error') return 'Error';
    if (valueStr.endsWith('.')) return valueStr;
    if (valueStr.includes('e') || valueStr.includes('E')) return valueStr;

    const num = Number(valueStr);
    if (!Number.isFinite(num)) return 'Error';

    const [intPart, decPart] = valueStr.split('.');
    const formattedInt = Number(intPart).toLocaleString('en-US');
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
  }

  function formatPendingUnaryPrefix(fn) {
    switch (fn) {
      case 'sin':
      case 'cos':
      case 'tan':
      case 'ln':
      case 'log':
      case 'sqrt':
        return `${unaryLabels[fn]}(`;
      case 'inv':
        return '1/(';
      case 'abs':
        return '|';
      case 'exp10':
        return '10^(';
      default:
        return `${fn}(`;
    }
  }

  function updateDisplay(customExpression = null) {
    const formattedCurrent = formatNumber(currentInput);

    if (pendingUnary) {
      const prefix = formatPendingUnaryPrefix(pendingUnary);
      const typingArg = !shouldResetScreen && currentInput !== '0';
      outputEl.textContent = typingArg ? `${prefix}${formattedCurrent}` : prefix;
      expressionEl.textContent =
        previousInput !== null && operator
          ? `${formatNumber(previousInput)} ${operatorSymbols[operator] || operator}`
          : '';
      return;
    }

    outputEl.textContent = formattedCurrent;

    if (customExpression !== null) {
      expressionEl.textContent = customExpression;
    } else if (previousInput !== null && operator) {
      expressionEl.textContent = `${formatNumber(previousInput)} ${operatorSymbols[operator] || operator}`;
    } else {
      expressionEl.textContent = '';
    }
  }

  function clearAll() {
    currentInput = '0';
    previousInput = null;
    operator = null;
    pendingUnary = null;
    shouldResetScreen = false;
    updateDisplay('');
  }

  function appendDigit(digit) {
    if (pendingUnary) {
      if (shouldResetScreen || currentInput === '0') {
        currentInput = digit;
        shouldResetScreen = false;
      } else {
        currentInput += digit;
      }
      updateDisplay();
      return;
    }

    if (currentInput === 'Error' || shouldResetScreen) {
      currentInput = digit;
      shouldResetScreen = false;
    } else if (currentInput === '0') {
      currentInput = digit;
    } else {
      currentInput += digit;
    }
    updateDisplay();
  }

  function appendDecimal() {
    if (pendingUnary) {
      if (shouldResetScreen || currentInput === '0') {
        currentInput = '0.';
        shouldResetScreen = false;
      } else if (!currentInput.includes('.')) {
        currentInput += '.';
      }
      updateDisplay();
      return;
    }

    if (currentInput === 'Error' || shouldResetScreen) {
      currentInput = '0.';
      shouldResetScreen = false;
      updateDisplay();
      return;
    }
    if (!currentInput.includes('.')) {
      currentInput += '.';
      updateDisplay();
    }
  }

  function toggleSign() {
    if (currentInput === '0' || currentInput === 'Error') return;
    currentInput = currentInput.startsWith('-')
      ? currentInput.slice(1)
      : `-${currentInput}`;
    updateDisplay();
  }

  function applyPercent() {
    if (currentInput === 'Error') return;
    const num = Number(currentInput);
    if (!Number.isFinite(num)) return;
    currentInput = cleanFloat(num / 100);
    updateDisplay();
  }

  function deleteLast() {
    if (pendingUnary && (shouldResetScreen || currentInput === '0')) {
      pendingUnary = null;
      updateDisplay();
      return;
    }

    if (currentInput === 'Error' || shouldResetScreen) {
      clearAll();
      return;
    }
    if (currentInput.length <= 1 || (currentInput.length === 2 && currentInput.startsWith('-'))) {
      currentInput = '0';
    } else {
      currentInput = currentInput.slice(0, -1);
    }
    updateDisplay();
  }

  function applyConstant(name) {
    currentInput = name === 'pi' ? cleanFloat(Math.PI) : cleanFloat(Math.E);
    shouldResetScreen = false;
    updateDisplay();
  }

  function factorial(n) {
    if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
    let res = 1;
    for (let i = 2; i <= n; i += 1) {
      res *= i;
    }
    return res;
  }

  function evaluateUnary(fn, rawValueStr) {
    const x = Number(rawValueStr);
    if (!Number.isFinite(x)) {
      return { value: 'Error', label: '' };
    }

    const toRad = (deg) => (deg * Math.PI) / 180;
    let result;
    let label = '';

    switch (fn) {
      case 'sin': {
        const angle = isDegreeMode ? toRad(x) : x;
        result = Math.sin(angle);
        label = `sin(${formatNumber(rawValueStr)}${isDegreeMode ? '°' : ''})`;
        break;
      }
      case 'cos': {
        const angle = isDegreeMode ? toRad(x) : x;
        result = Math.cos(angle);
        label = `cos(${formatNumber(rawValueStr)}${isDegreeMode ? '°' : ''})`;
        break;
      }
      case 'tan': {
        if (isDegreeMode && Math.abs((((x % 180) + 180) % 180) - 90) < 1e-12) {
          result = NaN;
        } else {
          const angle = isDegreeMode ? toRad(x) : x;
          result = Math.tan(angle);
        }
        label = `tan(${formatNumber(rawValueStr)}${isDegreeMode ? '°' : ''})`;
        break;
      }
      case 'ln':
        result = x <= 0 ? NaN : Math.log(x);
        label = `ln(${formatNumber(rawValueStr)})`;
        break;
      case 'log':
        result = x <= 0 ? NaN : Math.log10(x);
        label = `log(${formatNumber(rawValueStr)})`;
        break;
      case 'sqrt':
        result = x < 0 ? NaN : Math.sqrt(x);
        label = `√(${formatNumber(rawValueStr)})`;
        break;
      case 'sq':
        result = x * x;
        label = `(${formatNumber(rawValueStr)})²`;
        break;
      case 'inv':
        result = x === 0 ? NaN : 1 / x;
        label = `1/(${formatNumber(rawValueStr)})`;
        break;
      case 'fact':
        result = factorial(x);
        label = `${formatNumber(rawValueStr)}!`;
        break;
      case 'abs':
        result = Math.abs(x);
        label = `|${formatNumber(rawValueStr)}|`;
        break;
      case 'exp10':
        result = Math.pow(10, x);
        label = `10^(${formatNumber(rawValueStr)})`;
        break;
      default:
        return { value: rawValueStr, label: '' };
    }

    return { value: cleanFloat(result), label };
  }

  function handleUnaryButton(fn) {
    if (currentInput === 'Error') return;

    // If user already entered a number and hasn't just reset after '=' or a pending function,
    // evaluate immediately (e.g., typing 30 then clicking sin)
    const hasTypedNumber = !shouldResetScreen && currentInput !== '0';

    if (hasTypedNumber && !pendingUnary) {
      const { value, label } = evaluateUnary(fn, currentInput);
      currentInput = value;
      shouldResetScreen = true;
      updateDisplay(label);
      return;
    }

    // Otherwise queue the function so clicking digits next fills the argument (e.g., sin -> 30 -> =)
    pendingUnary = fn;
    currentInput = '0';
    shouldResetScreen = true;
    updateDisplay();
  }

  function resolvePendingUnaryIfAny() {
    if (!pendingUnary) return null;
    const { value, label } = evaluateUnary(pendingUnary, currentInput);
    pendingUnary = null;
    currentInput = value;
    shouldResetScreen = true;
    return label;
  }

  function compute(aStr, bStr, op) {
    const a = Number(aStr);
    const b = Number(bStr);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return 'Error';

    let result;
    switch (op) {
      case '+':
        result = a + b;
        break;
      case '-':
        result = a - b;
        break;
      case '*':
        result = a * b;
        break;
      case '/':
        if (b === 0) return 'Error';
        result = a / b;
        break;
      case '^':
        result = Math.pow(a, b);
        break;
      default:
        return bStr;
    }

    return cleanFloat(result);
  }

  function handleOperator(nextOperator) {
    if (currentInput === 'Error') return;

    resolvePendingUnaryIfAny();
    if (currentInput === 'Error') {
      updateDisplay('');
      return;
    }

    if (operator && !shouldResetScreen && previousInput !== null) {
      const result = compute(previousInput, currentInput, operator);
      if (result === 'Error') {
        currentInput = 'Error';
        previousInput = null;
        operator = null;
        shouldResetScreen = true;
        updateDisplay('');
        return;
      }
      currentInput = result;
      previousInput = result;
    } else {
      previousInput = currentInput;
    }

    operator = nextOperator;
    shouldResetScreen = true;
    updateDisplay();
  }

  function handleEquals() {
    if (currentInput === 'Error') return;

    if (pendingUnary && (operator === null || previousInput === null)) {
      const label = resolvePendingUnaryIfAny();
      updateDisplay(label ? `${label} =` : '');
      return;
    }

    if (pendingUnary) {
      resolvePendingUnaryIfAny();
      if (currentInput === 'Error') {
        updateDisplay('');
        return;
      }
    }

    if (operator === null || previousInput === null) return;

    const exprText = `${formatNumber(previousInput)} ${operatorSymbols[operator]} ${formatNumber(currentInput)} =`;
    const result = compute(previousInput, currentInput, operator);

    currentInput = result;
    previousInput = null;
    operator = null;
    shouldResetScreen = true;

    updateDisplay(exprText);
  }

  function executeAction(action, value) {
    switch (action) {
      case 'clear':
        clearAll();
        break;
      case 'delete':
        deleteLast();
        break;
      case 'percent':
        applyPercent();
        break;
      case 'sign':
        toggleSign();
        break;
      case 'decimal':
        appendDecimal();
        break;
      case 'digit':
        appendDigit(value);
        break;
      case 'operator':
        handleOperator(value);
        break;
      case 'unary':
        handleUnaryButton(value);
        break;
      case 'constant':
        applyConstant(value);
        break;
      case 'equals':
        handleEquals();
        break;
      default:
        break;
    }
  }

  openSciBtn?.addEventListener('click', openSciPopup);
  closeSciBtn?.addEventListener('click', closeSciPopup);
  doneSciBtn?.addEventListener('click', closeSciPopup);

  sciPopup?.addEventListener('click', (event) => {
    if (event.target === sciPopup) {
      closeSciPopup();
    }
  });

  angleModeBtn?.addEventListener('click', () => {
    isDegreeMode = !isDegreeMode;
    angleModeBtn.textContent = isDegreeMode ? 'DEG' : 'RAD';
    updateDisplay();
  });

  sciGrid?.addEventListener('click', (event) => {
    const button = event.target.closest('button.sci-key');
    if (!button || !button.dataset.action) return;
    executeAction(button.dataset.action, button.dataset.value);
    closeSciPopup();
  });

  keypad?.addEventListener('click', (event) => {
    const button = event.target.closest('button.key');
    if (!button) return;
    executeAction(button.dataset.action, button.dataset.value);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sciPopup && !sciPopup.hidden) {
      closeSciPopup();
      return;
    }

    const { key } = event;
    if (/^[0-9]$/.test(key)) {
      appendDigit(key);
    } else if (key === '.') {
      appendDecimal();
    } else if (['+', '-', '*', '/', '^'].includes(key)) {
      handleOperator(key);
    } else if (key === 'Enter' || key === '=') {
      event.preventDefault();
      handleEquals();
    } else if (key === 'Backspace') {
      deleteLast();
    } else if (key === 'Escape') {
      clearAll();
    } else if (key === '%') {
      applyPercent();
    }
  });

  updateDisplay('');
});