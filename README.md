# Responsive Calculator — CodeAlpha Frontend Development Internship

This is my calculator project for **Task (Frontend Development Internship @ CodeAlpha)**. The task was to build a working calculator using only HTML, CSS and JavaScript, so that's exactly what I did — no Bootstrap, no React, no libraries, just plain front-end code.

I wanted it to look like something I'd actually be proud to put in my portfolio, so instead of a plain white calculator I went with a dark, glass-style design with a bit of animation. It was a good excuse to practice writing clean, organized JavaScript instead of cramming everything into one big file.

## 📌 Project Overview

The app is a fully working calculator that runs in the browser. You can do all the basic operations (add, subtract, multiply, divide), use percentages, clear the input, backspace one character at a time, and use your keyboard instead of clicking if you want to. I also added a **calculation history panel** as an extra feature — it saves your past calculations in the browser so you can look back at them or reuse a result, even after refreshing the page.

I spent most of my time on two things: making sure the actual math logic doesn't break on edge cases (like dividing by zero, or pressing operators repeatedly), and making the UI feel smooth and "alive" with small animations instead of just static buttons.

## ✨ Features

- Basic operations: addition, subtraction, multiplication, division
- Percentage (%) — and it's "smart" about it, e.g. `200 + 10%` gives you `220`, not `0.1`
- Decimal point support (blocks entering more than one `.` in a number)
- Clear (`AC`) and Backspace (`⌫`)
- Full keyboard support (numbers, `+ - * /`, `Enter`, `Backspace`, `Esc`)
- **Bonus: Calculation History panel** — logs every calculation, saved with `localStorage`, click an old result to reuse it, and a button to clear it all
- Error handling for divide-by-zero and other invalid results (shows `Error` instead of crashing or showing `Infinity`)
- Pressing `=` again after a result repeats the last operation (like a real calculator does)
- Button ripple effect + hover/press animations
- Dark theme with a glassmorphism look
- Responsive layout — works on desktop, tablet and mobile

## 🛠️ Technologies Used

- **HTML5** — semantic markup, no divs-for-everything
- **CSS3** — custom properties (variables), Flexbox, CSS Grid for the keypad, `backdrop-filter` for the glass effect, media queries for responsiveness
- **Vanilla JavaScript (ES6+)** — classes, template-free DOM manipulation, `localStorage` for the history feature
- **Google Fonts** — Space Grotesk (UI text) and JetBrains Mono (the number display, so digits line up nicely)

No frameworks, no build tools, no npm install — you can just open the HTML file and it works.

## 📁 Folder Structure

```
CodeAlpha_Calculator/
│
├── assets/
│   ├── screenshots/     # App screenshots for this README
│   └── icons/           # Favicon / small SVG icons used in the UI
├── css/
│   └── style.css        # All styling — variables, layout, components, responsiveness
├── js/
│   └── script.js        # Calculator logic + UI wiring + history feature
├── index.html            # Main HTML file
├── README.md             # You're reading it
└── LICENSE                # MIT license
```

## ⚙️ Installation

You don't need to install anything, but here's how to get it running locally:

1. Download this repo or clone it:
   ```bash
   git clone https://github.com/aparnasingh19/CodeAlpha_Calculator.git
   ```
2. Open the folder and double-click `index.html` — it'll open in your default browser.

That's it. If you'd rather run it through a local server (not required, but avoids some browser quirks with fonts):

```bash
cd CodeAlpha_Calculator
python3 -m http.server 8000
```

Then go to `http://localhost:8000` in your browser.

## 🚀 Usage

- Click the buttons like a normal calculator, or just type on your keyboard.
- `Enter` or `=` calculates the result.
- `Backspace` deletes the last digit you typed.
- `Esc` clears everything (same as the `AC` button).
- Click the clock icon at the top of the calculator to open your **history** — click any past result to load it back in, or hit "Clear history" to wipe it.

## 🔮 Future Improvements

Things I'd like to add if I keep working on this after the internship:

- A light/dark theme toggle (right now it's dark-only)
- Scientific mode (square root, powers, trig functions)
- A "memory" feature (M+, M-, MR, MC) like physical calculators have
- Copy result to clipboard with one click
- Unit tests for the calculator logic (I tested it manually and with a small Node script while building it, but proper automated tests would be better)
- Maybe turn it into a PWA so it can be installed like an app

## 📸 Screenshots

_Add your own screenshots here once the app is running on your machine — screenshots go in `assets/screenshots/`._

```
![Desktop view](assets/screenshots/desktop-view.png)
![Mobile view](assets/screenshots/mobile-view.png)
```

## 👤 Author

**Aparna Singh**
Frontend Development Intern @ CodeAlpha

- GitHub: https://github.com/aparnasingh19
- LinkedIn: https://linkedin.com/in/aparna-singh-1b97863a7/

---

*Built as part of the CodeAlpha Frontend Development Internship program.*
