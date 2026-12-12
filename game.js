const gameView = document.querySelector("#game-view");
const gameCanvas = document.querySelector("#game-canvas");

if (gameView && gameCanvas) {
  const context = gameCanvas.getContext("2d");
  const scoreOutput = document.querySelector("#game-score");
  const levelOutput = document.querySelector("#game-level");
  const levelProgressOutput = document.querySelector("#game-level-progress");
  const streakOutput = document.querySelector("#game-streak");
  const timerOutput = document.querySelector("#game-timer");
  const progressTrack = document.querySelector(".game-progress-track");
  const progressFill = document.querySelector("#game-progress-fill");
  const canvasHud = document.querySelector(".game-canvas-hud");
  const questionCount = document.querySelector("#game-question-count");
  const questionTopic = document.querySelector("#game-question-topic");
  const questionTitle = document.querySelector("#game-question-title");
  const feedbackOutput = document.querySelector("#game-feedback");
  const missionStatus = document.querySelector("#game-mission-status");
  const successBanner = document.querySelector("#game-success");
  const answerButtons = [...document.querySelectorAll(".game-answer")];
  const restartButton = document.querySelector("#game-restart");

  const levelTimes = [35, 28, 20, 15];
  const questions = [
    {
      topic: "C++",
      prompt: "What does Arif usually do in his free time to prepare for his professional future?",
      answer: "C++ tutorials",
      distractors: ["Video games", "Mobile apps"]
    },
    {
      topic: "ADA University",
      prompt: "Which university and major is Arif currently studying?",
      answer: "ADA IT",
      distractors: ["BSU CS", "BHOS SE"]
    },
    {
      topic: "Twisty Puzzles",
      prompt: "Which types of twist puzzles does Arif enjoy solving?",
      answer: "3x3, 4x4, Pyraminx",
      distractors: ["2x2, Megaminx", "Mirror, Skewb"]
    },
    {
      topic: "SITE 1101",
      prompt: "What did Arif build and test for SITE 1101 Project 01?",
      answer: "NOT, AND, OR gates",
      distractors: ["EV3 robot", "Python calculator"]
    },
    {
      topic: "Coding Background",
      prompt: "How long has Arif been familiar with coding, and what foundational languages did he know at the DIM level?",
      answer: "4 yrs · Python, HTML",
      distractors: ["1 yr · C++, Java", "2 yrs · HTML, CSS"]
    },
    {
      topic: "Table Tennis",
      prompt: "How does playing Table Tennis help Arif in his free time?",
      answer: "Clear head & friends",
      distractors: ["Faster typing", "Math practice"]
    },
    {
      topic: "Chess",
      prompt: "Which free-time activity helps Arif think a few moves ahead and focus on strategy rather than rushing?",
      answer: "Chess",
      distractors: ["Watching movies", "Football"]
    },
    {
      topic: "SITE 1101 · Project 03",
      prompt: "Which programming tool and robot were used in Level 3 (Outreach & Robotics) for SITE 1101 Project 3?",
      answer: "EV3 + MakeCode JS",
      distractors: ["Arduino + C++", "LEGO Spike"]
    },
    {
      topic: "SITE 1101 · Project 01",
      prompt: "What was demonstrated to show that the logic gates worked in SITE 1101 Project 01?",
      answer: "LED lit up",
      distractors: ["Buzzer rang", "Motor spun"]
    },
    {
      topic: "Journey & Skill Quest",
      prompt: "What are the four stages in Arif's \"Journey & Skill Quest\"?",
      answer: "4 quest levels",
      distractors: ["3 school years", "2 coding exams"]
    }
  ];

  const game = {
    width: 0,
    height: 0,
    score: 0,
    level: 1,
    levelPoints: 0,
    streak: 0,
    timerRemaining: levelTimes[0],
    elapsed: 0,
    phase: "playing",
    phaseTimer: 0,
    feedbackNext: "next",
    questionDeck: questions.slice(),
    levelQuestions: [],
    questionIndex: 0,
    currentQuestion: null,
    asteroids: [],
    stars: [],
    particles: [],
    projectile: null,
    lastFrame: 0,
    frameId: null
  };

  if (!context) {
    missionStatus.textContent = "This browser could not start the canvas game.";
    console.error("Quizlet Blast requires a browser with 2D canvas support.");
  } else {
    function shuffle(items) {
      const shuffled = [...items];
      for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const otherIndex = Math.floor(Math.random() * (index + 1));
        [shuffled[index], shuffled[otherIndex]] = [shuffled[otherIndex], shuffled[index]];
      }
      return shuffled;
    }

    function updateTimer(value) {
      if (value) {
        timerOutput.textContent = value;
        timerOutput.classList.remove("is-urgent", "is-expired");
        return;
      }
      const seconds = Math.max(0, Math.ceil(game.timerRemaining));
      timerOutput.textContent = `${seconds}s`;
      timerOutput.classList.toggle("is-urgent", seconds <= 5 && game.phase !== "timeout");
      timerOutput.classList.toggle("is-expired", game.phase === "timeout");
    }

    function updateScoreboard() {
      scoreOutput.textContent = String(game.score);
      levelOutput.textContent = `${game.level} / 4`;
      levelProgressOutput.textContent = `${game.levelPoints} / 50`;
      streakOutput.textContent = String(game.streak);
      progressFill.style.width = `${Math.min(game.levelPoints, 50) * 2}%`;
      progressTrack.setAttribute("aria-valuenow", String(game.levelPoints));
    }

    function asteroidLayout(index) {
      const width = Math.min(228, Math.max(132, game.width * 0.55));
      const height = Math.min(86, Math.max(68, game.height * 0.205));
      const centers = [0.27, 0.73, 0.5];
      const x = Math.max(width / 2 + 6, Math.min(game.width - width / 2 - 6, game.width * centers[index]));
      const hudHeight = canvasHud.getBoundingClientRect().height;
      const firstY = Math.max(height / 2 + 8, game.height * 0.34, hudHeight + height / 2 + 8);
      const lastY = game.height - height / 2 - 55;
      const y = firstY + (lastY - firstY) * (index / 2);
      return { x, y, width, height };
    }

    function positionAsteroids() {
      game.asteroids.forEach((asteroid, index) => {
        Object.assign(asteroid, asteroidLayout(index));
        asteroid.baseX = asteroid.x;
        asteroid.baseY = asteroid.y;
      });
    }

    function showAnswerAsteroids() {
      const options = shuffle([
        { text: game.currentQuestion.answer, correct: true },
        ...game.currentQuestion.distractors.map((text) => ({ text, correct: false }))
      ]);
      game.asteroids = options.map((option, index) => ({
        ...option,
        label: String.fromCharCode(65 + index),
        phase: index * 1.8
      }));
      positionAsteroids();
      answerButtons.forEach((button, index) => {
        button.textContent = options[index].text;
        button.setAttribute("aria-label", `Answer ${index + 1}: ${options[index].text}`);
        button.dataset.asteroidIndex = String(index);
      });
    }

    function showQuestion() {
      game.currentQuestion = game.levelQuestions[game.questionIndex];
      questionTitle.textContent = game.currentQuestion.prompt;
      questionTopic.textContent = game.currentQuestion.topic;
      questionCount.textContent = `Question ${game.questionIndex + 1} / 5`;
      feedbackOutput.textContent = "Click the asteroid with the correct answer.";
      feedbackOutput.classList.remove("is-correct", "is-incorrect");
      gameCanvas.setAttribute("aria-label", `Question ${game.questionIndex + 1} of 5. Click one of three floating answer asteroids or press 1, 2, or 3.`);
      showAnswerAsteroids();
      missionStatus.textContent = "Choose an asteroid to fire";
    }

    function startLevel() {
      if (game.questionDeck.length < 5) game.questionDeck = questions.slice();
      game.levelQuestions = game.questionDeck.splice(0, 5);
      game.questionIndex = 0;
      game.currentQuestion = null;
      game.timerRemaining = levelTimes[game.level - 1];
      game.phase = "playing";
      game.phaseTimer = 0;
      game.projectile = null;
      successBanner.hidden = true;
      successBanner.classList.remove("is-timeout");
      updateScoreboard();
      updateTimer();
      showQuestion();
    }

    function addBurst(x, y, color, count = 20) {
      for (let index = 0; index < count; index += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 35 + Math.random() * 135;
        game.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.35 + Math.random() * 0.5,
          color,
          size: 1.5 + Math.random() * 2.4
        });
      }
    }

    function fireAt(index) {
      if (game.phase !== "playing" || game.projectile || !game.asteroids[index]) return;
      const target = game.asteroids[index];
      game.projectile = {
        target,
        fromX: game.width / 2,
        fromY: game.height - 42,
        targetX: target.x,
        targetY: target.y,
        elapsed: 0,
        duration: 260
      };
      missionStatus.textContent = `Firing at answer ${target.label}`;
    }

    function beginFeedback(message, isCorrect, nextAction) {
      game.phase = "feedback";
      game.phaseTimer = 550;
      game.feedbackNext = nextAction;
      game.projectile = null;
      game.asteroids = [];
      feedbackOutput.textContent = message;
      feedbackOutput.classList.toggle("is-correct", isCorrect);
      feedbackOutput.classList.toggle("is-incorrect", !isCorrect);
    }

    function clearLevel() {
      game.phase = game.level === 4 ? "complete" : "level-success";
      game.asteroids = [];
      successBanner.classList.remove("is-timeout");
      successBanner.textContent = game.level === 4
        ? "Successful! Level 4 Cleared — Quizlet Blast Complete!"
        : `Successful! Level ${game.level} Cleared`;
      successBanner.hidden = false;
      feedbackOutput.textContent = game.level === 4
        ? "All four levels cleared. You scored 200 points!"
        : `Level ${game.level} cleared! Preparing Level ${game.level + 1}.`;
      feedbackOutput.classList.add("is-correct");
      feedbackOutput.classList.remove("is-incorrect");
      missionStatus.textContent = game.level === 4 ? "Quizlet Blast complete" : "Level cleared · preparing next level";
      updateTimer(game.level === 4 ? "DONE" : "CLEAR");
      game.phaseTimer = game.level === 4 ? 0 : 2100;
    }

    function finishShot(target) {
      addBurst(target.x, target.y, target.correct ? "#75e6b0" : "#ffad73", 28);
      if (!target.correct) {
        game.streak = 0;
        updateScoreboard();
        beginFeedback("Wrong asteroid! No points lost. Try this question again.", false, "retry");
        missionStatus.textContent = "Missed it · same question, timer continues";
        return;
      }

      game.score += 10;
      game.levelPoints += 10;
      game.streak += 1;
      updateScoreboard();
      if (game.levelPoints === 50) {
        clearLevel();
        return;
      }

      game.questionIndex += 1;
      beginFeedback(`Correct! +10 points · ${game.levelPoints} / 50 level points · streak ${game.streak}.`, true, "next");
      missionStatus.textContent = "Correct hit · +10 points";
    }

    function timeOutLevel() {
      game.timerRemaining = 0;
      game.streak = 0;
      game.asteroids.forEach((asteroid) => addBurst(asteroid.x, asteroid.y, "#80b9df", 8));
      game.asteroids = [];
      game.projectile = null;
      game.phase = "timeout";
      successBanner.classList.add("is-timeout");
      successBanner.textContent = `Time's up! Level ${game.level} not cleared`;
      successBanner.hidden = false;
      feedbackOutput.textContent = `Level time expired at ${game.levelPoints} / 50 points. Restart the mission to try again.`;
      feedbackOutput.classList.remove("is-correct");
      feedbackOutput.classList.add("is-incorrect");
      missionStatus.textContent = "Time's up · restart to try again";
      updateScoreboard();
      updateTimer();
    }

    function advanceLevel() {
      game.level += 1;
      game.levelPoints = 0;
      startLevel();
    }

    function updateScene(delta) {
      const seconds = delta / 1000;
      game.elapsed += seconds;

      game.stars.forEach((star) => {
        star.opacity = star.baseOpacity + Math.sin(game.elapsed * star.speed + star.phase) * 0.15;
      });
      game.particles.forEach((particle) => {
        particle.x += particle.vx * seconds;
        particle.y += particle.vy * seconds;
        particle.life -= seconds;
      });
      game.particles = game.particles.filter((particle) => particle.life > 0);

      if (game.phase === "playing" || game.phase === "feedback") {
        game.timerRemaining -= seconds;
        if (game.phase === "playing") {
          game.asteroids.forEach((asteroid) => {
            asteroid.x = asteroid.baseX + Math.sin(game.elapsed * 1.25 + asteroid.phase) * 4;
            asteroid.y = asteroid.baseY + Math.sin(game.elapsed * 1.7 + asteroid.phase) * 4;
          });
          if (game.projectile) {
            game.projectile.elapsed += delta;
            game.projectile.targetX = game.projectile.target.x;
            game.projectile.targetY = game.projectile.target.y;
            if (game.projectile.elapsed >= game.projectile.duration) {
              const target = game.projectile.target;
              game.projectile = null;
              finishShot(target);
            }
          }
        }

        if (game.timerRemaining <= 0 && (game.phase === "playing" || game.phase === "feedback")) {
          timeOutLevel();
        } else if (game.phase === "feedback") {
          updateTimer();
          game.phaseTimer -= delta;
          if (game.phaseTimer <= 0) {
            game.phase = "playing";
            if (game.feedbackNext === "retry") showAnswerAsteroids();
            else showQuestion();
          }
        } else if (game.phase === "playing") {
          updateTimer();
        }
      } else if (game.phase === "level-success") {
        game.phaseTimer -= delta;
        if (game.phaseTimer <= 0) {
          advanceLevel();
        }
      }
    }

    function wrapText(text, maxWidth) {
      const words = text.split(/\s+/);
      const lines = [];
      let line = "";
      words.forEach((word) => {
        const candidate = line ? `${line} ${word}` : word;
        if (line && context.measureText(candidate).width > maxWidth) {
          lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      });
      if (line) lines.push(line);
      return lines;
    }

    function drawRings() {
      context.save();
      context.translate(game.width / 2, game.height * 0.56);
      context.rotate(-0.15);
      context.strokeStyle = "rgb(100 190 238 / 9%)";
      context.lineWidth = 1;
      [0.34, 0.49, 0.66].forEach((scale) => {
        context.beginPath();
        context.ellipse(0, 0, game.width * scale, game.height * scale * 0.38, 0, 0, Math.PI * 2);
        context.stroke();
      });
      context.restore();
    }

    function drawAsteroid(asteroid) {
      const { x, y, width, height } = asteroid;
      const vertexCount = 12;
      context.save();
      context.translate(x, y);
      context.rotate(Math.sin(game.elapsed * 0.35 + asteroid.phase) * 0.04);
      context.beginPath();
      for (let point = 0; point < vertexCount; point += 1) {
        const angle = (point / vertexCount) * Math.PI * 2;
        const roughness = 0.91 + (Math.sin(point * 5.7 + asteroid.phase) + 1) * 0.045;
        const px = Math.cos(angle) * width * 0.5 * roughness;
        const py = Math.sin(angle) * height * 0.5 * roughness;
        if (point === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
      context.fillStyle = "rgb(47 82 110 / 94%)";
      context.strokeStyle = "#83d7ef";
      context.lineWidth = 1.5;
      context.shadowBlur = 12;
      context.shadowColor = "rgb(93 202 246 / 28%)";
      context.fill();
      context.stroke();
      context.shadowBlur = 0;

      context.fillStyle = "#b9e8ff";
      context.font = '700 9px "DM Sans", sans-serif';
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(asteroid.label, 0, -height * 0.32);
      context.fillStyle = "#fff";
      context.font = '500 10px "DM Sans", sans-serif';
      const lines = wrapText(asteroid.text, width - 25);
      const lineHeight = 12;
      const firstLineY = -((lines.length - 1) * lineHeight) / 2 + 5;
      lines.forEach((line, index) => {
        context.fillText(line, 0, firstLineY + index * lineHeight, width - 23);
      });
      context.restore();
    }

    function drawShip() {
      const shipX = game.width / 2;
      const shipY = game.height - 25;
      const flameSize = 14 + Math.sin(game.elapsed * 18) * 3;
      context.save();
      context.translate(shipX, shipY);
      context.fillStyle = "rgb(51 194 255 / 28%)";
      context.beginPath();
      context.moveTo(-6, 11);
      context.lineTo(0, 11 + flameSize);
      context.lineTo(6, 11);
      context.closePath();
      context.fill();
      context.fillStyle = "#1d6fd6";
      context.strokeStyle = "#a9eaff";
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(0, -19);
      context.lineTo(14, 12);
      context.lineTo(0, 7);
      context.lineTo(-14, 12);
      context.closePath();
      context.fill();
      context.stroke();
      context.fillStyle = "#e7f8ff";
      context.beginPath();
      context.ellipse(0, -3, 3.5, 5, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }

    function drawProjectile() {
      if (!game.projectile) return;
      const projectile = game.projectile;
      const progress = Math.min(projectile.elapsed / projectile.duration, 1);
      const x = projectile.fromX + (projectile.targetX - projectile.fromX) * progress;
      const y = projectile.fromY + (projectile.targetY - projectile.fromY) * progress;
      context.save();
      context.lineWidth = 3;
      context.strokeStyle = "rgb(92 222 255 / 42%)";
      context.shadowBlur = 14;
      context.shadowColor = "#62dfff";
      context.beginPath();
      context.moveTo(projectile.fromX, projectile.fromY);
      context.lineTo(x, y);
      context.stroke();
      context.fillStyle = "#e6fcff";
      context.beginPath();
      context.arc(x, y, 4, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }

    function drawScene() {
      if (!context || game.width === 0 || game.height === 0) return;
      context.clearRect(0, 0, game.width, game.height);
      const background = context.createLinearGradient(0, 0, 0, game.height);
      background.addColorStop(0, "#0b2744");
      background.addColorStop(1, "#07172a");
      context.fillStyle = background;
      context.fillRect(0, 0, game.width, game.height);
      drawRings();

      game.stars.forEach((star) => {
        context.globalAlpha = Math.max(0.08, star.opacity);
        context.fillStyle = "#d9efff";
        context.beginPath();
        context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        context.fill();
      });
      context.globalAlpha = 1;
      game.asteroids.forEach(drawAsteroid);
      game.particles.forEach((particle) => {
        context.globalAlpha = Math.max(0, Math.min(1, particle.life / 0.85));
        context.fillStyle = particle.color;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        context.fill();
      });
      context.globalAlpha = 1;
      drawProjectile();
      drawShip();
    }

    function resizeCanvas() {
      const bounds = gameCanvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const widthChanged = Math.abs(bounds.width - game.width) > 0.5;
      const heightChanged = Math.abs(bounds.height - game.height) > 0.5;
      if (!widthChanged && !heightChanged && gameCanvas.width === Math.round(bounds.width * pixelRatio)) return;

      game.width = bounds.width;
      game.height = bounds.height;
      gameCanvas.width = Math.round(bounds.width * pixelRatio);
      gameCanvas.height = Math.round(bounds.height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      game.stars = Array.from({ length: Math.max(40, Math.floor(game.width / 6)) }, () => ({
        x: Math.random() * game.width,
        y: Math.random() * game.height,
        radius: Math.random() * 1.4 + 0.3,
        baseOpacity: Math.random() * 0.45 + 0.18,
        opacity: 0.4,
        speed: Math.random() * 2 + 0.4,
        phase: Math.random() * Math.PI * 2
      }));
      if (game.asteroids.length) positionAsteroids();
      drawScene();
    }

    function animate(timestamp) {
      if (!game.width || !game.height) resizeCanvas();
      if (!game.width || !game.height) {
        game.lastFrame = timestamp;
        game.frameId = window.requestAnimationFrame(animate);
        return;
      }
      if (!game.lastFrame) game.lastFrame = timestamp;
      const delta = Math.min(timestamp - game.lastFrame, 50);
      game.lastFrame = timestamp;
      updateScene(delta);
      drawScene();
      game.frameId = window.requestAnimationFrame(animate);
    }

    function startLoop() {
      if (game.frameId !== null) return;
      resizeCanvas();
      game.lastFrame = 0;
      game.frameId = window.requestAnimationFrame(animate);
    }

    function stopLoop() {
      if (game.frameId === null) return;
      window.cancelAnimationFrame(game.frameId);
      game.frameId = null;
      game.lastFrame = 0;
    }

    function startMission() {
      game.questionDeck = questions.slice();
      game.level = 1;
      game.score = 0;
      game.levelPoints = 0;
      game.streak = 0;
      game.elapsed = 0;
      game.asteroids = [];
      game.particles = [];
      game.projectile = null;
      startLevel();
      startLoop();
    }

    game.questionDeck = questions.slice();
    startLevel();
    resizeCanvas();

    answerButtons.forEach((button) => {
      button.addEventListener("click", () => fireAt(Number(button.dataset.asteroidIndex)));
    });
    restartButton.addEventListener("click", startMission);
    gameCanvas.addEventListener("pointerdown", (event) => {
      const bounds = gameCanvas.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const asteroidIndex = game.asteroids.findIndex((asteroid) => {
        const scaledX = (x - asteroid.x) / (asteroid.width * 0.56);
        const scaledY = (y - asteroid.y) / (asteroid.height * 0.58);
        return scaledX * scaledX + scaledY * scaledY <= 1;
      });
      if (asteroidIndex >= 0) {
        event.preventDefault();
        fireAt(asteroidIndex);
      }
    });
    gameCanvas.addEventListener("keydown", (event) => {
      if (!["1", "2", "3"].includes(event.key)) return;
      event.preventDefault();
      fireAt(Number(event.key) - 1);
    });
    window.addEventListener("resize", resizeCanvas);

    if ("ResizeObserver" in window) {
      const canvasObserver = new ResizeObserver(resizeCanvas);
      canvasObserver.observe(gameCanvas);
    }

    if ("IntersectionObserver" in window) {
      const gameObserver = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) startLoop();
        else stopLoop();
      });
      gameObserver.observe(gameView);
    } else {
      startLoop();
    }
  }
}
