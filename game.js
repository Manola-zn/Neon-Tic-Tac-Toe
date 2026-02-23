// ------------------- GAME LOGIC -------------------

// --- Elements ---
const cells = document.querySelectorAll('[data-cell]');
const turnIndicator = document.getElementById('turnIndicator');
const nextRoundBtnPopup = document.getElementById('nextRoundBtnPopup');
const restartBtn = document.getElementById('restartBtn');
const homeBtn = document.getElementById('homeBtn');
const overlay = document.getElementById('overlay');
const statusPopup = document.getElementById('statusPopup');
const statusMessage = document.getElementById('statusMessage');
const winningLine = document.getElementById('winningLine');
const winFancy = document.getElementById('winFancy');
const grid = document.getElementById("gridContainer");

const scoreALabel = document.getElementById('scoreA-label');
const scoreAValue = document.getElementById('scoreA-value');
const scoreBLabel = document.getElementById('scoreB-label');
const scoreBValue = document.getElementById('scoreB-value');
const drawScoreEl = document.getElementById('draw-score');

const clickSound = document.getElementById('clickSound');
const winSound = document.getElementById('winSound');
const drawSound = document.getElementById('drawSound');
const quitBtn = document.getElementById('quitBtn');

// --- Game State ---
let board = Array(9).fill('');
let currentTurn = 'X';
let gameActive = true;
let scores = { X:0, O:0, draw:0 };
let playerMark = 'X', mode = 'cpu', difficultyValue = 'easy';

// --- Winning Combos ---
const winCombos = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
];

// --- URL Params ---
if (window.location.pathname.includes('game.html')) {
  const params = new URLSearchParams(window.location.search);
  playerMark = params.get('player') || 'X';
  mode = params.get('mode') || 'cpu';
  difficultyValue = params.get('difficulty') || 'easy';
  updateScoreboardLabels();
}

// ------------------- GAME FUNCTIONS -------------------
function updateScoreboardLabels() {
  if (!scoreALabel || !scoreBLabel) return;

  if (mode === 'cpu') {
    scoreALabel.textContent = playerMark === 'X' ? 'PLAYER' : 'CPU';
    scoreBLabel.textContent = playerMark === 'O' ? 'PLAYER' : 'CPU';
  } else {
    scoreALabel.textContent = 'PLAYER X';
    scoreBLabel.textContent = 'PLAYER O';
  }
}

function startGame() {
  board.fill('');
  cells.forEach(cell => {
    cell.textContent = '';
    cell.classList.remove('player-x','player-o');
    cell.removeEventListener('click', handleClick);
    cell.addEventListener('click', handleClick, { once:true });
  });

  // Reset winning line fully
  resetWinningLine();

  gameActive = true;
  currentTurn = playerMark;
  updateTurnIndicator();

  if (mode === 'cpu' && currentTurn !== playerMark) {
    setTimeout(cpuMove, 400);
  }
}

function handleClick(e) {
  const index = Array.from(cells).indexOf(e.target);
  if (!gameActive || board[index] !== '') return;

  board[index] = currentTurn;
  e.target.textContent = currentTurn;
  e.target.classList.add(currentTurn === 'X' ? 'player-x' : 'player-o');
  clickSound?.play();

  checkGameState();
}

function swapTurn() {
  currentTurn = currentTurn === 'X' ? 'O' : 'X';
  updateTurnIndicator();

  if (mode === 'cpu' && currentTurn !== playerMark && gameActive) {
    setTimeout(cpuMove, 400); // small delay for smoother UX
  }
}

function checkGameState() {
  if (!gameActive) return;
  handleGameEnd();
  if (gameActive) swapTurn();
}

function getWinningCombo() {
  for (let combo of winCombos) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return combo;
    }
  }
  return null;
}

function cpuMove() {
  if (!gameActive) return;

  const emptyIndexes = board.map((v,i) => v === '' ? i : null).filter(i => i !== null);
  if (emptyIndexes.length === 0) return;

  let move;
  if (difficultyValue === 'easy') {
    move = emptyIndexes[Math.floor(Math.random() * emptyIndexes.length)];
  } else {
    move = findBestMove() ?? emptyIndexes[Math.floor(Math.random() * emptyIndexes.length)];
  }

  if (move !== undefined && board[move] === '') {
    board[move] = currentTurn;
    const cell = cells[move];
    cell.textContent = currentTurn;
    cell.classList.add(currentTurn === 'X' ? 'player-x' : 'player-o');
    clickSound?.play();
    checkGameState();
  }
}

function findBestMove() {
  const aiMark = currentTurn;
  const playerOpp = aiMark === 'X' ? 'O' : 'X';

  for (let combo of winCombos) {
    const marks = combo.map(i => board[i]);
    if (marks.filter(m => m === aiMark).length === 2 && marks.includes('')) {
      return combo[marks.indexOf('')];
    }
  }

  for (let combo of winCombos) {
    const marks = combo.map(i => board[i]);
    if (marks.filter(m => m === playerOpp).length === 2 && marks.includes('')) {
      return combo[marks.indexOf('')];
    }
  }

  return null;
}

// ------------------- CHECK WIN -------------------
function checkWin() {
  for (let combo of winCombos) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], combo };
    }
  }
  return null;
}

function handleGameEnd() {
  const result = checkWin();

  if (result) {
    const { winner, combo } = result;
    gameActive = false;
    winSound?.play();
    updateScore(winner);
    showWinningLine(combo, winner); // pass winner
    showPopup(`${winner} Wins!`);
    triggerFireworks();
    highlightWinningCells(combo);
    return;
  }

  if (board.every(c => c !== '')) {
    gameActive = false;
    drawSound?.play();
    scores.draw++;
    drawScoreEl.textContent = scores.draw;
    showPopup("Draw!");
    fireworkBurstDraw(); 
    spawnSparkles(); 
  }
}

function highlightWinningCells(combo) {
  combo.forEach(i => {
    cells[i].classList.add('winner-glow');
  });
}

// ------------------- WINNING LINE -------------------
function showWinningLine(combo, winner) {
  resetWinningLine();

  const [startIdx, , endIdx] = combo;
  const parent = document.getElementById("game");
  if (!parent) return;
  const parentRect = parent.getBoundingClientRect();

  const startRect = cells[startIdx].getBoundingClientRect();
  const endRect = cells[endIdx].getBoundingClientRect();

  const startX = startRect.left - parentRect.left + startRect.width / 2;
  const startY = startRect.top - parentRect.top + startRect.height / 2;
  const endX = endRect.left - parentRect.left + endRect.width / 2;
  const endY = endRect.top - parentRect.top + endRect.height / 2;

  const dx = endX - startX;
  const dy = endY - startY;
  const length = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  winningLine.style.left = `${startX}px`;
  winningLine.style.top = `${startY}px`;
  winningLine.style.height = "10px";
  winningLine.style.transformOrigin = "0 50%";
  winningLine.style.transform = `rotate(${angle}deg)`;
  winningLine.classList.remove("hidden");

  if (winner === "X") {
    winningLine.classList.add("winning-line-x");
  } else if (winner === "O") {
    winningLine.classList.add("winning-line-o");
  }

  winningLine.animate(
    [{ width: "0px" }, { width: `${length}px` }],
    { duration: 400, easing: "ease-out", fill: "forwards" }
  );

  // Sparkles along the line
  spawnLineSparkles(startX, startY, endX, endY, winner);
}

function resetWinningLine() {
  // Reset all classes and styles
  winningLine.className = "winning-line hidden";
  winningLine.style.width = "";
  winningLine.style.height = "";
  winningLine.style.left = "";
  winningLine.style.top = "";
  winningLine.style.transform = "";
}

function updateTurnIndicator() {
  if (!currentTurn) return;

  turnIndicator.textContent = `TURN: ${currentTurn}`;

  if (currentTurn === 'X') {
    turnIndicator.style.color = '#ff3864';
    turnIndicator.style.textShadow = '0 0 5px #ff3864, 0 0 10px #ff3864, 0 0 20px #ff3864, 0 0 30px #ff3864';
  } else {
    turnIndicator.style.color = '#38b0ff';
    turnIndicator.style.textShadow = '0 0 5px #38b0ff, 0 0 10px #38b0ff, 0 0 20px #38b0ff, 0 0 30px #38b0ff';
  }
}

function updateScore(player) {
  scores[player]++;

  if (mode === 'cpu') {
    // Determine which label is the player vs CPU
    const isPlayer = player === playerMark;

    if (scoreALabel.textContent.includes('PLAYER')) {
      scoreAValue.textContent = isPlayer ? scores[player] : scores[player];
    }

    if (scoreALabel && scoreBLabel) {
      // Assign correctly
      if (isPlayer) {
        if (scoreALabel.textContent.includes('PLAYER')){
           scoreAValue.textContent = scores[player];
        } else {
          scoreBValue.textContent = scores[player];
        }
      } else {
        if (scoreALabel.textContent.includes('CPU')) {
          scoreAValue.textContent = scores[player];
        } else {
          scoreBValue.textContent = scores[player];
        } 
      }
    }
    return;
  }

  // PvP mode
  if (player === 'X') {
    scoreAValue.textContent = scores.X;
  }
  else {
    scoreBValue.textContent = scores.O;
  }
}

function showDrawPopup() {
  const popup = document.getElementById("statusPopup");
  popup.innerHTML = `<div class="win-fancy draw">DRAW!</div>`;
  popup.classList.add("status-show");

  const particlesContainer = document.createElement("div");
  particlesContainer.id = "winParticles";
  popup.appendChild(particlesContainer);

  // Spawn 30 white particles
  for (let i = 0; i < 30; i++) {
    const p = document.createElement("div");
    p.classList.add("draw-particle");
    // random position offsets
    p.style.setProperty("--x", `${(Math.random() - 0.5) * 200}px`);
    p.style.setProperty("--y", `${(Math.random() - 0.5) * 200}px`);
    particlesContainer.appendChild(p);

    // remove particle after animation
    setTimeout(() => p.remove(), 800);
  }

  // Optional: add floating sparkles
  for (let i = 0; i < 20; i++) {
    const s = document.createElement("div");
    s.classList.add("sparkle");
    s.style.setProperty("--sx", `${(Math.random() - 0.5) * 150}px`);
    s.style.setProperty("--sy", `${(Math.random() - 0.5) * 150}px`);
    particlesContainer.appendChild(s);
    setTimeout(() => s.remove(), 1300);
  }

  // Auto-hide popup after 2.5s
  setTimeout(() => {
    popup.classList.remove("status-show");
    particlesContainer.remove();
  }, 2500);
}

// Hide popup when clicking Next Round or Quit (reuse existing logic)
function hideDrawPopup() {
    const drawPopup = document.getElementById("drawFancy");
    const overlay = document.getElementById("overlay");

    drawPopup.classList.add("hidden");
    overlay.classList.remove("active");
}

function showPopup(msg) {
    const fancy = document.getElementById('winFancy');
    const winnerText = document.getElementById('winnerText');
    const winParticles = document.getElementById('winParticles');

    if (!fancy || !winnerText || !winParticles) return;

    // Clear old particles
    winParticles.innerHTML = "";

    // Reset classes
    fancy.classList.remove('draw', 'player-x', 'player-o', 'hidden');

    // Reset text color
    winnerText.style.color = '';

    if (msg.includes("Wins")) {
        const who = msg.replace(" Wins!", ""); // "X" or "O"
        winnerText.textContent = `${who.toUpperCase()} WINS!`;

        // Set popup colors
        if (who === "X") {
            fancy.classList.add('player-x');
            winnerText.style.color = '#ff3864';
        } else if (who === "O") {
            fancy.classList.add('player-o');
            winnerText.style.color = '#38b0ff';
        }

        // Trigger winner effects
        showWinEffects(who);

    } else if (msg.includes("Draw")) {
        winnerText.textContent = "DRAW!";
        fancy.classList.add('draw'); // neutral color
        winnerText.style.color = '#fff';

        // Fireworks for draw
        fireworkBurstDraw();  // 💥 new function
        spawnSparkles();      // optional extra sparkle
    }
    else {
            fancy.classList.add('hidden');
            return;
    }

    // Animate popup (common for win/draw)
    fancy.animate([
        { transform: 'scale(0.5)', opacity: 0 },
        { transform: 'scale(1.2)', opacity: 1 },
        { transform: 'scale(1)', opacity: 1 }
    ], { duration: 600, easing: 'ease-out', fill: 'forwards' });

    // Show overlay
    document.getElementById('overlay')?.classList.add('active');
    document.getElementById('statusPopup')?.classList.add('status-show');
}

// Function to show warning
function showWarning(msg, duration = 3000) {
  const pop = document.getElementById("warnPopup");
  const overlay = document.getElementById("warnOverlay");
  const text = document.getElementById("warnMessage");

  text.textContent = msg;

  // Show popup
  pop.classList.remove("hidden");
  overlay.classList.remove("hidden");

  // Trigger CSS animation
  setTimeout(() => {
    overlay.classList.add("active");
    pop.classList.add("show");
  }, 10);

  // Auto-hide after duration
  setTimeout(() => {
    pop.classList.remove("show");
    overlay.classList.remove("active");

    setTimeout(() => {
      pop.classList.add("hidden");
      overlay.classList.add("hidden");
    }, 250); // matches your CSS transition
  }, duration);
}

// Optional: Click OK still hides immediately
document.addEventListener("DOMContentLoaded", () => {
  const warnOkBtn = document.getElementById("warnOkBtn");
  if (warnOkBtn) {
    warnOkBtn.addEventListener("click", () => {
      const pop = document.getElementById("warnPopup");
      const overlay = document.getElementById("warnOverlay");

      pop.classList.remove("show");
      overlay.classList.remove("active");

      setTimeout(() => {
        pop.classList.add("hidden");
        overlay.classList.add("hidden");
      }, 250);
    });
  }
});

function nextRound() {
  overlay.classList.remove('active');
  statusPopup.classList.remove('status-show');
  winFancy.classList.add('hidden');
  cells.forEach(c => c.classList.remove('winner-glow'));
  resetWinningLine();
  startGame();
}

function goHome() {
  window.location.href = 'choose.html';
}

// Fireworks (unchanged)
function triggerFireworks() {
  const numConfetti = 40;
  const rect = document.getElementById('game')?.getBoundingClientRect();
  if (!rect) return;

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  for (let i = 0; i < numConfetti; i++) {
    const confetti = document.createElement('div');
    confetti.classList.add('confetti');

    const x = (Math.random() - 0.5) * 400 + 'px';
    const y = (Math.random() - 0.5) * 400 + 'px';
    confetti.style.setProperty('--x', x);
    confetti.style.setProperty('--y', y);

    confetti.style.left = centerX + 'px';
    confetti.style.top = centerY + 'px';
    document.body.appendChild(confetti);

    setTimeout(() => confetti.remove(), 1500);
  }
}

function fireworkBurstExtreme(winner = "X") {
    const fwColor = winner === "X" ? "#ff3864" : "#38b0ff";
    const count = 120; // EXTREME FIREWORKS

    for (let i = 0; i < count; i++) {
        const particle = document.createElement("div");

        // Random type
        const type = Math.floor(Math.random() * 3);
        particle.classList.add("firework-icon");

        if (type === 0) particle.textContent = "⭐";
        if (type === 1) particle.textContent = "✨";
        if (type === 2) {
            particle.classList.add("firework-dot");
            particle.style.background = fwColor;
        }

        particle.style.color = fwColor;

        // random explosion directions
        const angle = Math.random() * Math.PI * 2;
        const distance = 150 + Math.random() * 250; // HUGE blast
        particle.style.setProperty("--x", `${Math.cos(angle) * distance}px`);
        particle.style.setProperty("--y", `${Math.sin(angle) * distance}px`);

        // random initial position (near popup)
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        particle.style.left = `${cx}px`;
        particle.style.top = `${cy}px`;

        document.body.appendChild(particle);

        // remove when done
        setTimeout(() => particle.remove(), 1200);
    }
}

// ---------------- DRAW EFFECTS ----------------
function fireworkBurstDraw() {
    const drawPopup = document.getElementById('drawFancy');
    const winParticles = document.getElementById('winParticles');
    if (!drawPopup || !winParticles) return;

    // Get center of the draw popup
    const rect = drawPopup.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const count = 80; // number of particles

    for (let i = 0; i < count; i++) {
        const particle = document.createElement('div');

        // Randomly choose particle type
        const type = Math.floor(Math.random() * 3);

        particle.classList.add('draw-particle');

        if (type === 0) particle.textContent = "⭐";
        else if (type === 1) particle.textContent = "✨";
        else particle.textContent = Math.random() > 0.5 ? "X" : "O"; // floating X/O

        particle.style.color = "#ffffff"; // white for draw
        particle.style.fontSize = `${12 + Math.random() * 12}px`;
        particle.style.opacity = 0.8;

        // Random explosion direction and distance
        const angle = Math.random() * Math.PI * 2;
        const distance = 80 + Math.random() * 120;

        particle.style.setProperty('--x', `${Math.cos(angle) * distance}px`);
        particle.style.setProperty('--y', `${Math.sin(angle) * distance}px`);

        // Position at center of draw popup
        particle.style.left = `${cx}px`;
        particle.style.top = `${cy}px`;

        // Append to particle container
        winParticles.appendChild(particle);

        // Remove after animation
        particle.addEventListener('animationend', () => particle.remove());
    }
}

function spawnDrawSparkles() {
    const winParticles = document.getElementById('winParticles');
    if (!winParticles) return;

    const count = 40; // fewer sparkles for elegance
    for (let i = 0; i < count; i++) {
        const sparkle = document.createElement('div');
        sparkle.classList.add('sparkle');

        // small random offsets around the center
        const sx = (Math.random() - 0.5) * 200;
        const sy = (Math.random() - 0.5) * 200;
        sparkle.style.setProperty('--sx', `${sx}px`);
        sparkle.style.setProperty('--sy', `${sy}px`);

        sparkle.style.backgroundColor = '#ffffff';
        sparkle.style.opacity = 0.6;

        // initial position (center of screen)
        sparkle.style.left = `${window.innerWidth / 2}px`;
        sparkle.style.top = `${window.innerHeight / 2}px`;

        winParticles.appendChild(sparkle);

        // remove when animation ends
        sparkle.addEventListener('animationend', () => sparkle.remove());
    }
}

function showDrawEffects() {
    fireworkBurstDraw();     // main floating X/O & stars
    spawnDrawSparkles();     // subtle sparkles for elegance
}

function spawnSparkles() {
  const winParticles = document.getElementById('winParticles');
  if (!winParticles) return;

  const count = 80; // more sparkles
  for (let i = 0; i < count; i++) {
    const sparkle = document.createElement('div');
    sparkle.classList.add('sparkle');

    const sx = (Math.random() - 0.5) * 300; 
    const sy = (Math.random() - 0.5) * 300;

    sparkle.style.setProperty('--sx', `${sx}px`);
    sparkle.style.setProperty('--sy', `${sy}px`);

    winParticles.appendChild(sparkle);

    sparkle.addEventListener('animationend', () => sparkle.remove());
  }
}

function spawnLineSparkles(x1, y1, x2, y2, winner) {
  const winParticles = document.getElementById('winParticles');
  if (!winParticles) return;

  const color = winner === "X" ? "#ff3864" : winner === "O" ? "#38b0ff" : "#0ff";
  winParticles.style.setProperty('--accent', color);

  const count = 30; // Number of sparkles
  for (let i = 0; i < count; i++) {
    const sparkle = document.createElement('div');
    sparkle.classList.add('sparkle');

    // Random position along the line
    const t = Math.random();
    const posX = x1 + (x2 - x1) * t;
    const posY = y1 + (y2 - y1) * t;

    sparkle.style.left = `${posX}px`;
    sparkle.style.top = `${posY}px`;

    // Random small offset for animation
    const sx = (Math.random() - 0.5) * 100;
    const sy = (Math.random() - 0.5) * 100;
    sparkle.style.setProperty('--sx', `${sx}px`);
    sparkle.style.setProperty('--sy', `${sy}px`);

    winParticles.appendChild(sparkle);

    sparkle.addEventListener('animationend', () => sparkle.remove());
  }
}

// Combined trigger function
function showWinEffects(winner) {
  const winParticles = document.getElementById('winParticles');
  if (!winParticles) return;

  // Set particle color to match winner
  const color = winner === "X" ? "#ff3864" : winner === "O" ? "#38b0ff" : "#0ff";
  winParticles.style.setProperty('--accent', color);

  // Fire both effects
  fireworkBurstExtreme(winner);
  spawnSparkles();
}

function spawnBackgroundFirework() {
    const container = document.getElementById("bgFireworks");
    if (!container) return;

    const count = 40; // particles per explosion
    const x = Math.random() * window.innerWidth;
    const y = Math.random() * window.innerHeight;

    const color = ["#ff3864", "#38b0ff", "#0fff95", "#fff700"][Math.floor(Math.random()*4)];

    for (let i = 0; i < count; i++) {
        const p = document.createElement("div");
        p.classList.add("bg-firework");

        const angle = Math.random() * Math.PI * 2;
        const speed = 80 + Math.random() * 120;

        p.style.left = `${x}px`;
        p.style.top = `${y}px`;
        p.style.setProperty("--x", `${Math.cos(angle) * speed}px`);
        p.style.setProperty("--y", `${Math.sin(angle) * speed}px`);
        p.style.setProperty("--fw-color", color);

        container.appendChild(p);

        setTimeout(() => p.remove(), 1000);
    }
}

// --- Event Listeners ---
restartBtn?.addEventListener('click', startGame);
nextRoundBtnPopup?.addEventListener('click', nextRound);
homeBtn?.addEventListener('click', goHome);
quitBtn?.addEventListener('click', goHome);
overlay?.addEventListener('click', nextRound);

// --- Initialize ---
if (cells.length > 0) startGame();

// ------------------- CHOOSE PAGE LOGIC -------------------
if (document.querySelector('.xo-toggle')) {
  const xoToggle = document.querySelector('.card > .xo-toggle');
  const xoButtons = xoToggle.querySelectorAll('.xo-btn');
  const xoSlider = xoToggle.querySelector('.slider');

  const diffToggle = document.querySelector('.difficulty-toggle');
  const diffButtons = diffToggle.querySelectorAll('.xo-btn');
  const diffSlider = diffToggle.querySelector('.slider');


  const difficultyContainer = document.getElementById('difficultyContainer');
  const modeButtons = document.querySelectorAll('.mode-btn');
  const modeSelect = document.querySelector('.mode-select');

  let playerMark = null;
  let difficultyValue = null;

  // Start hidden
  difficultyContainer.classList.add('hidden');
  modeSelect.classList.add('hidden');

  // ---- STEP 1: PLAYER PICKS X OR O ----
  xoButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      xoButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      playerMark = btn.dataset.mark;
      if (xoSlider){
        xoSlider.style.left = playerMark === 'X' ? '5px' : '75px';
      } 

      const xoNote = document.getElementById("xoNote");  
      if (xoNote) {
        xoNote.style.display = "none";
      } 

      // Show difficulty selector
      difficultyContainer.classList.remove('hidden');
      difficultyContainer.classList.add('fade-in');

      // Hide CPU/PVP buttons until difficulty is chosen
      modeSelect.classList.add('hidden');

      // Reset difficulty selection
      diffButtons.forEach(b => b.classList.remove('active'));
      difficultyValue = null;
      diffSlider.style.left = '5px';
    });
  });

  // ---- STEP 2: PLAYER PICKS DIFFICULTY ----
  diffButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      diffButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      difficultyValue = btn.dataset.diff;

      if (diffSlider) {
        if (difficultyValue === 'easy') {
          diffSlider.style.left = '5px';
        } else if (difficultyValue === 'medium') {
          diffSlider.style.left = '75px'; 
        } else {
          diffSlider.style.left = '145px';
        } 
      }

      // Now show CPU / PVP buttons
      modeSelect.classList.remove('hidden');
      modeSelect.classList.add('fade-in');
    });
  });

  // ---- STEP 3: PLAYER PICKS CPU OR PVP ----
  modeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      if (!playerMark) {
        return showWarning("Please choose X or O first!");
      } 

      if (!difficultyValue) {
         return showWarning("Please choose a difficulty first!");
      }

      const mode = btn.dataset.mode;
      window.location.href = `game.html?player=${playerMark}&mode=${mode}&difficulty=${difficultyValue}`;
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsOverlay = document.getElementById('settingsOverlay');
  const settingsPopup = document.getElementById('settingsPopup');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const soundToggle = document.getElementById('soundToggle');
  const themeButtons = document.querySelectorAll('.theme-btn');

  function openSettings() {
    settingsOverlay?.classList.add('active');
    settingsPopup?.classList.add('active');
  }

  function closeSettings() {
    settingsOverlay?.classList.remove('active');
    settingsPopup?.classList.remove('active');
  }

  settingsBtn?.addEventListener('click', openSettings);
  settingsOverlay?.addEventListener('click', closeSettings);
  closeSettingsBtn?.addEventListener('click', closeSettings);
  settingsPopup?.addEventListener('click', e => e.stopPropagation());

  // SOUND
  if (soundToggle) {
    const savedSound = localStorage.getItem('soundEnabled');
    if (savedSound !== null) soundToggle.checked = savedSound === 'true';

    soundToggle.addEventListener('change', () => {
      const enabled = soundToggle.checked;
      localStorage.setItem('soundEnabled', enabled);
      clickSound.muted = !enabled;
      winSound.muted = !enabled;
      drawSound.muted = !enabled;
    });
  }

  // THEME
  if (themeButtons.length) {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.body.setAttribute('data-theme', savedTheme);

    themeButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.theme === savedTheme));

    themeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        themeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const theme = btn.dataset.theme;
        localStorage.setItem('theme', theme);
        document.body.setAttribute('data-theme', theme);
      });
    });
  }
});
