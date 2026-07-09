/* ==========================================================================
   MODERN CALCULATOR — SCRIPT
   CodeAlpha Frontend Development Internship Project

   Architecture
   ------------
   A small state machine (CalculatorEngine) owns all arithmetic state and
   knows nothing about the DOM. A separate UI layer reads/writes the DOM
   and wires up events. This separation keeps the logic unit-testable and
   easy to reason about, instead of one giant click handler.

   Table of contents
   ------------------
   1. CalculatorEngine (state + arithmetic)
   2. DOM references
   3. Render function
   4. Input handlers (buttons)
   5. Keyboard support
   6. Ripple / press animation helpers
   7. Calculation history (bonus feature)
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. CALCULATOR ENGINE
     A tiny finite-state machine. At any time it holds:
       - currentOperand:  the number currently being typed/displayed
       - previousOperand: the number captured before an operator was chosen
       - operator:        '+', '-', '*', '/' or null
       - overwrite:       true right after "=" or an operator, so the next
                           digit typed starts a fresh number instead of
                           appending to the old result
       - lastOperator / lastOperand: remember the operation that was just
                           performed so that pressing "=" again repeats it
                           on the new result (matches the behaviour of most
                           physical/desktop calculators, e.g. 5 + 3 = 8,
                           pressing "=" again gives 11, then 14, ...)
     -------------------------------------------------------------------------- */
  class CalculatorEngine {
    constructor() {
      this.reset();
    }

    reset() {
      this.currentOperand = '0';
      this.previousOperand = '';
      this.operator = null;
      this.overwrite = false;
      this.error = false;
      this.lastOperator = null;
      this.lastOperand = null;
    }

    inputDigit(digit) {
      // Typing after an error should start a brand new calculation.
      if (this.error) this.reset();

      if (this.overwrite) {
        this.currentOperand = digit;
        this.overwrite = false;
        return;
      }

      // Prevent multiple leading zeros (e.g. "007" -> "7").
      if (this.currentOperand === '0') {
        this.currentOperand = digit;
        return;
      }

      // Cap length so extremely long numbers don't overflow the display
      // or silently lose precision in a confusing way.
      if (this.currentOperand.replace('-', '').length >= 15) return;

      this.currentOperand += digit;
    }

    inputDecimal() {
      if (this.error) this.reset();

      if (this.overwrite) {
        this.currentOperand = '0.';
        this.overwrite = false;
        return;
      }

      // Edge case: only one decimal point is allowed per number.
      if (!this.currentOperand.includes('.')) {
        this.currentOperand += '.';
      }
    }

    chooseOperator(op) {
      if (this.error) this.reset();

      // Nothing typed yet at all -> ignore the operator press.
      if (this.currentOperand === '' && this.previousOperand === '') return;

      // Edge case (repeated operators): if the user presses +, then -,
      // then * before typing a second number, we must NOT run compute()
      // each time (that would use the same operand twice per press).
      // Instead we simply swap which operator is "armed" and keep waiting
      // for the second operand. compute() only runs once an operand
      // has actually been typed after the first operator (overwrite=false).
      if (this.previousOperand !== '' && !this.overwrite) {
        this.compute();
      }

      this.operator = op;
      this.previousOperand = this.currentOperand;
      this.overwrite = true;
    }

    /** Backspace: delete the last character of the current operand. */
    deleteDigit() {
      if (this.error) {
        this.reset();
        return;
      }
      if (this.overwrite) return; // nothing to delete from a just-computed result

      const isNegativeSingleDigit =
        this.currentOperand.length === 2 && this.currentOperand.startsWith('-');

      if (this.currentOperand.length <= 1 || isNegativeSingleDigit) {
        this.currentOperand = '0';
      } else {
        this.currentOperand = this.currentOperand.slice(0, -1);
      }
    }

    /**
     * Percent — made "contextual" like most real calculators:
     *  - Typed alone (e.g. "50" then "%") -> 50 / 100 = 0.5
     *  - Typed mid-expression (e.g. "200" "+" "10" "%") -> treats 10% as
     *    10% OF the previous operand (200), i.e. behaves like "+ 20",
     *    which is what most people expect a percentage key to do inside
     *    a running calculation.
     */
    percent() {
      if (this.error) this.reset();
      const current = parseFloat(this.currentOperand);
      if (Number.isNaN(current)) return;

      if (this.operator && this.previousOperand !== '') {
        const prev = parseFloat(this.previousOperand);
        this.currentOperand = String(this.roundResult((prev * current) / 100));
      } else {
        this.currentOperand = String(this.roundResult(current / 100));
      }
    }

    compute() {
      const prev = parseFloat(this.previousOperand);
      const current = parseFloat(this.currentOperand);

      // Edge case: guard against a malformed/incomplete expression
      // (should not normally happen given the UI, but keeps the engine
      // safe if it's ever reused outside this page).
      if (Number.isNaN(prev) || Number.isNaN(current)) return;

      let result;
      switch (this.operator) {
        case '+':
          result = prev + current;
          break;
        case '-':
          result = prev - current;
          break;
        case '*':
          result = prev * current;
          break;
        case '/':
          // Edge case: division by zero. Flag a clean error state instead
          // of showing "Infinity" or crashing the app.
          if (current === 0) {
            this.error = true;
            this.currentOperand = 'Error';
            this.previousOperand = '';
            this.operator = null;
            this.overwrite = true;
            return;
          }
          result = prev / current;
          break;
        default:
          // Edge case: compute() called with no valid operator set.
          return;
      }

      // Guard against floating point artefacts (e.g. 0.1 + 0.2) and
      // absurdly long decimal tails.
      result = this.roundResult(result);

      // Edge case: overflow (e.g. multiplying two very large numbers)
      // produces Infinity/-Infinity, which we also treat as an error.
      if (!Number.isFinite(result)) {
        this.error = true;
        this.currentOperand = 'Error';
        this.previousOperand = '';
        this.operator = null;
        this.overwrite = true;
        return;
      }

      // Remember this operation so a follow-up "=" press can repeat it
      // against the new result (see class comment above).
      this.lastOperator = this.operator;
      this.lastOperand = this.currentOperand;

      this.currentOperand = String(result);
      this.previousOperand = '';
      this.operator = null;
      this.overwrite = true;
    }

    /** Repeats the most recently completed operation on the current
     *  result. Triggered when "=" is pressed again with no new operator
     *  chosen in between (e.g. 5 + 3 = 8, then "=" -> 11). */
    repeatLastOperation() {
      if (!this.lastOperator || this.lastOperand === null) return;
      this.previousOperand = this.currentOperand;
      this.operator = this.lastOperator;
      this.currentOperand = this.lastOperand;
      this.compute();
    }

    roundResult(value) {
      // Round to 10 significant decimal places to kill floating point
      // noise, then let parseFloat strip any trailing zeros.
      return parseFloat(value.toFixed(10));
    }

    /** Human-readable operator symbol for the expression line. */
    static operatorSymbol(op) {
      return { '+': '+', '-': '−', '*': '×', '/': '÷' }[op] || '';
    }

    /** Formats a numeric string with thousands separators, preserving a
     *  trailing decimal point while the user is still typing. */
    static formatOperand(operandString) {
      if (operandString === '' || operandString === undefined || operandString === null) return '';
      if (operandString === 'Error') return 'Error';
      if (operandString === '-') return '-';

      const isNegative = operandString.startsWith('-');
      const unsigned = isNegative ? operandString.slice(1) : operandString;

      const [integerPart, decimalPart] = unsigned.split('.');
      const integerDigits = parseFloat(integerPart || '0');
      let formattedInteger;

      if (Number.isNaN(integerDigits)) {
        formattedInteger = integerPart;
      } else {
        formattedInteger = integerDigits.toLocaleString('en-US', {
          maximumFractionDigits: 0,
        });
      }

      let formatted = formattedInteger;
      if (decimalPart !== undefined) {
        formatted += '.' + decimalPart;
      }
      return (isNegative ? '-' : '') + formatted;
    }
  }

  /* ------------------------------------------------------------------------
     2. DOM REFERENCES
     -------------------------------------------------------------------------- */
  const engine = new CalculatorEngine();

  const resultEl = document.getElementById('result');
  const expressionEl = document.getElementById('expression');
  const keys = Array.from(document.querySelectorAll('.key'));
  const operatorKeys = document.querySelectorAll('.key--operator');

  /* ------------------------------------------------------------------------
     3. RENDER
     Single source of truth: after every state mutation we call render()
     to sync the DOM. This avoids DOM writes scattered through the logic.
     -------------------------------------------------------------------------- */
  function render() {
    // Main (current) number.
    resultEl.textContent = CalculatorEngine.formatOperand(engine.currentOperand);

    // Secondary expression line, e.g. "12 +"
    if (engine.operator && engine.previousOperand !== '') {
      expressionEl.textContent =
        CalculatorEngine.formatOperand(engine.previousOperand) +
        ' ' +
        CalculatorEngine.operatorSymbol(engine.operator);
    } else if (engine.operator) {
      expressionEl.textContent = CalculatorEngine.operatorSymbol(engine.operator);
    } else {
      expressionEl.innerHTML = '&nbsp;';
    }

    // Error visual state.
    resultEl.classList.toggle('is-error', engine.error);

    // Highlight the operator that is currently "armed".
    operatorKeys.forEach((btn) => {
      const action = btn.dataset.action;
      const isActive =
        engine.operator &&
        actionToOperatorSymbol(action) === engine.operator &&
        engine.overwrite;
      btn.classList.toggle('is-active', Boolean(isActive));
    });
  }

  function actionToOperatorSymbol(action) {
    return { add: '+', subtract: '-', multiply: '*', divide: '/' }[action] || null;
  }

  /** Briefly re-triggers the "landed" flash animation on the result text. */
  function flashResult() {
    resultEl.classList.remove('is-result');
    // Force reflow so the animation can restart on repeated equals presses.
    void resultEl.offsetWidth;
    resultEl.classList.add('is-result');
  }

  /* ------------------------------------------------------------------------
     4. INPUT HANDLERS
     -------------------------------------------------------------------------- */
  function handleDigit(digit) {
    engine.inputDigit(digit);
    render();
  }

  function handleOperator(action) {
    const op = actionToOperatorSymbol(action);
    if (!op) return;
    engine.chooseOperator(op);
    render();
  }

  function handleEquals() {
    // Edge case (repeated equals): if there's no pending operator but the
    // last action was a successful computation, repeat that operation on
    // the current result instead of doing nothing.
    const canRepeat = !engine.operator && engine.overwrite && engine.lastOperator;

    if (!engine.operator && !canRepeat) return; // nothing to calculate yet

    let expressionText;

    if (engine.operator) {
      expressionText =
        CalculatorEngine.formatOperand(engine.previousOperand) +
        ' ' +
        CalculatorEngine.operatorSymbol(engine.operator) +
        ' ' +
        CalculatorEngine.formatOperand(engine.currentOperand);
      engine.compute();
    } else {
      expressionText =
        CalculatorEngine.formatOperand(engine.currentOperand) +
        ' ' +
        CalculatorEngine.operatorSymbol(engine.lastOperator) +
        ' ' +
        CalculatorEngine.formatOperand(engine.lastOperand);
      engine.repeatLastOperation();
    }

    render();

    if (!engine.error) {
      flashResult();
      // Bonus feature: log every successful calculation to history.
      addHistoryEntry(expressionText, engine.currentOperand);
    }
  }

  function handleClear() {
    engine.reset();
    render();
  }

  function handleBackspace() {
    engine.deleteDigit();
    render();
  }

  function handleDecimal() {
    engine.inputDecimal();
    render();
  }

  function handlePercent() {
    engine.percent();
    render();
  }

  function handleKeyAction(button) {
    const { number, action } = button.dataset;

    if (number !== undefined) {
      handleDigit(number);
      return;
    }

    switch (action) {
      case 'add':
      case 'subtract':
      case 'multiply':
      case 'divide':
        handleOperator(action);
        break;
      case 'equals':
        handleEquals();
        break;
      case 'clear':
        handleClear();
        break;
      case 'backspace':
        handleBackspace();
        break;
      case 'decimal':
        handleDecimal();
        break;
      case 'percent':
        handlePercent();
        break;
      default:
        break;
    }
  }

  keys.forEach((button) => {
    button.addEventListener('click', (event) => {
      spawnRipple(button, event);
      handleKeyAction(button);
    });
  });

  /* ------------------------------------------------------------------------
     5. KEYBOARD SUPPORT
     Maps physical keys to the same handlers used by the on-screen buttons,
     and gives the matching button a momentary ".is-pressed" state so the
     UI visibly reacts to keyboard input too.
     -------------------------------------------------------------------------- */
  const KEY_TO_SELECTOR = {
    '0': '[data-number="0"]',
    '1': '[data-number="1"]',
    '2': '[data-number="2"]',
    '3': '[data-number="3"]',
    '4': '[data-number="4"]',
    '5': '[data-number="5"]',
    '6': '[data-number="6"]',
    '7': '[data-number="7"]',
    '8': '[data-number="8"]',
    '9': '[data-number="9"]',
    '.': '[data-action="decimal"]',
    '+': '[data-action="add"]',
    '-': '[data-action="subtract"]',
    '*': '[data-action="multiply"]',
    // Edge case: support both lower- and upper-case "x" as a multiply
    // shortcut, since Shift+x is easy to trigger by accident.
    'x': '[data-action="multiply"]',
    'X': '[data-action="multiply"]',
    '/': '[data-action="divide"]',
    '%': '[data-action="percent"]',
    'Enter': '[data-action="equals"]',
    '=': '[data-action="equals"]',
    'Backspace': '[data-action="backspace"]',
    'Escape': '[data-action="clear"]',
    'Delete': '[data-action="clear"]',
  };

  window.addEventListener('keydown', (event) => {
    // Edge case: if the history panel is open, Escape should close the
    // panel rather than also clearing the calculator underneath it.
    if (event.key === 'Escape' && historyPanel.classList.contains('is-open')) {
      event.preventDefault();
      closeHistoryPanel();
      return;
    }

    const selector = KEY_TO_SELECTOR[event.key];
    if (!selector) return;

    // Prevent the browser from scrolling on Space/Backspace, etc.
    event.preventDefault();

    const button = document.querySelector(selector);
    if (!button) return;

    button.classList.add('is-pressed');
    handleKeyAction(button);
  });

  window.addEventListener('keyup', (event) => {
    const selector = KEY_TO_SELECTOR[event.key];
    if (!selector) return;
    const button = document.querySelector(selector);
    if (button) button.classList.remove('is-pressed');
  });

  /* ------------------------------------------------------------------------
     6. RIPPLE ANIMATION
     Purely cosmetic: creates a short-lived <span> at the click coordinates
     and lets the CSS keyframe animate it outward, then removes it from
     the DOM once the animation ends.
     -------------------------------------------------------------------------- */
  function spawnRipple(button, event) {
    const ripple = document.createElement('span');
    ripple.className = 'key__ripple';

    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);

    // Support both mouse clicks and programmatic/touch activation.
    const originX = event && event.clientX ? event.clientX - rect.left : rect.width / 2;
    const originY = event && event.clientY ? event.clientY - rect.top : rect.height / 2;

    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${originX - size / 2}px`;
    ripple.style.top = `${originY - size / 2}px`;

    button.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  }

  /* ------------------------------------------------------------------------
     7. CALCULATION HISTORY (bonus feature)
     A slide-out panel that logs every successful calculation. Entries are
     persisted to localStorage so the history survives a page refresh, and
     clicking an entry loads its result back into the calculator display.
     Wrapped in try/catch because localStorage can throw in private
     browsing modes or when storage is disabled — the calculator should
     keep working even if history can't be saved.
     -------------------------------------------------------------------------- */
  const HISTORY_STORAGE_KEY = 'modern-calculator-history';
  const HISTORY_MAX_ENTRIES = 50;

  const historyToggleBtn = document.getElementById('history-toggle');
  const historyCloseBtn = document.getElementById('history-close');
  const historyPanel = document.getElementById('history-panel');
  const historyBackdrop = document.getElementById('history-backdrop');
  const historyListEl = document.getElementById('history-list');
  const historyClearBtn = document.getElementById('history-clear');

  let historyEntries = loadHistory();

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      // Storage unavailable or corrupted data — fail safe with an empty list.
      return [];
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historyEntries));
    } catch (err) {
      // Silently ignore: history becomes session-only if storage fails.
    }
  }

  function addHistoryEntry(expression, rawResult) {
    historyEntries.unshift({ expression, result: rawResult });

    // Edge case: cap history length so localStorage doesn't grow forever.
    if (historyEntries.length > HISTORY_MAX_ENTRIES) {
      historyEntries = historyEntries.slice(0, HISTORY_MAX_ENTRIES);
    }

    saveHistory();
    renderHistory();
  }

  function clearHistory() {
    historyEntries = [];
    saveHistory();
    renderHistory();
  }

  function renderHistory() {
    historyListEl.innerHTML = '';

    if (historyEntries.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'history-panel__empty';
      empty.id = 'history-empty';
      empty.textContent = 'No calculations yet.';
      historyListEl.appendChild(empty);
      return;
    }

    historyEntries.forEach((entry) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'history-entry';
      btn.setAttribute('aria-label', `Reuse result: ${entry.expression} equals ${entry.result}`);

      const expressionLine = document.createElement('div');
      expressionLine.className = 'history-entry__expression';
      expressionLine.textContent = `${entry.expression} =`;

      const resultLine = document.createElement('div');
      resultLine.className = 'history-entry__result';
      resultLine.textContent = CalculatorEngine.formatOperand(entry.result);

      btn.appendChild(expressionLine);
      btn.appendChild(resultLine);

      // Clicking a history entry loads that result back into the display
      // so the user can keep calculating from it.
      btn.addEventListener('click', () => {
        engine.reset();
        engine.currentOperand = entry.result;
        engine.overwrite = false;
        render();
        closeHistoryPanel();
      });

      li.appendChild(btn);
      historyListEl.appendChild(li);
    });
  }

  function openHistoryPanel() {
    historyPanel.classList.add('is-open');
    historyBackdrop.classList.add('is-visible');
    historyPanel.setAttribute('aria-hidden', 'false');
    historyToggleBtn.setAttribute('aria-expanded', 'true');
  }

  function closeHistoryPanel() {
    historyPanel.classList.remove('is-open');
    historyBackdrop.classList.remove('is-visible');
    historyPanel.setAttribute('aria-hidden', 'true');
    historyToggleBtn.setAttribute('aria-expanded', 'false');
  }

  historyToggleBtn.addEventListener('click', () => {
    const isOpen = historyPanel.classList.contains('is-open');
    if (isOpen) {
      closeHistoryPanel();
    } else {
      openHistoryPanel();
    }
  });

  historyCloseBtn.addEventListener('click', closeHistoryPanel);
  historyBackdrop.addEventListener('click', closeHistoryPanel);
  historyClearBtn.addEventListener('click', clearHistory);

  /* ------------------------------------------------------------------------
     INITIAL RENDER
     -------------------------------------------------------------------------- */
  renderHistory();
  render();
})();
