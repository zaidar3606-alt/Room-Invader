
document.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("grid");
  const scoreDisplay = document.getElementById("score");
  const levelDisplay = document.getElementById("level");
  const enemyDisplay = document.getElementById("enemies");

  const width = 10;
  const tileSize = 48;

  const squares = [];
  let score = 0;
  let level = 0;
  let playerPosition = 40;
  let enemies = [];
  let playerDirection = "right";
  let gameRunning = true;

  // y,w,x,z = corner walls  |  a,b = side walls  |  c,d = top/bottom walls
  // ) = lanterns  |  ( = fire pots |  % = left door |  ^ = top door |  $ = stairs
  // * = slicer enemy  |  } = skeletor enemy  |  (space) = empty walkable area

  const maps = [
    // Level 1 - Tutorial: 2 enemies, open layout
    [
      "ycc)cc^ccw",
      "a        b",
      "a      * b",
      "a    (   b",
      "%        b",
      "a    (   b",
      "a  *     b",
      "a        b",
      "xdd)dd)ddz",
    ],
    // Level 2 - 3 enemies, stairs introduced
    [
      "yccccccccw",
      "a        b",
      ")        )",
      "a        b",
      "a        b",
      "a    $   b",
      ")   }  * )",
      "a *      b",
      "xddddddddz",
    ],
    // Level 3 - 4 enemies, more obstacles blocking movement
    [
      "ycc^cccccw",
      "a        b",
      "a * )  * b",
      "a        b",
      "a (    ( b",
      "a        b",
      "a }    } b",
      "a        b",
      "xddddddddz",
    ],
    // Level 4 - 5 enemies, cramped dungeon with fire pots narrowing paths
    [
      "ycc^cccccw",
      "a        b",
      "a(  *  ( b",
      "a        b",
      "a   (  * b",
      "a        b",
      "a)      )b",
      "a   }    b",
      "xddddddddz",
    ],
    // Level 5 - 6 enemies, left side fully open for player spawn
    [
      "ycc^cccccw",
      "a        b",
      "a    *   b",
      "a    }   b",
      "%        b",
      "a    }   b",
      "a    *   b",
      "a        b",
      "xddddddddz",
    ],
    // Level 6 - Boss level: 7 enemies, maximum clutter, stairs at center
    [
      "yccccccccw",
      "a        b",
      "a* ) ( *}b",
      "a        b",
      "a   $  ( b",
      "a        b",
      "a}* ( *} b",
      "a   )    b",
      "xddddddddz",
    ],
  ];

  // Difficulty scaling per level: enemy speed multiplier
  const speedMultipliers = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7];

  function createBoard() {
    gameRunning = true;
    grid.innerHTML = "";
    squares.length = 0;
    enemies = [];

    playerPosition = 40;

    const currentMap = maps[level];
    const rows = currentMap.length;

    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < width; j++) {
        const square = document.createElement("div");
        square.setAttribute("id", i * width + j);
        const char = currentMap[i] && currentMap[i][j] ? currentMap[i][j] : " ";
        addMapElement(square, char, j, i);
        grid.appendChild(square);
        squares.push(square);
      }
    }
    createPlayer();
    updateDisplays();
  }

  function addMapElement(square, char, x, y) {
    switch (char) {
      case "a":
        square.classList.add("left-wall");
        break;
      case "b":
        square.classList.add("right-wall");
        break;
      case "c":
        square.classList.add("top-wall");
        break;
      case "d":
        square.classList.add("bottom-wall");
        break;
      case "w":
        square.classList.add("top-right-wall");
        break;
      case "x":
        square.classList.add("bottom-left-wall");
        break;
      case "y":
        square.classList.add("top-left-wall");
        break;
      case "z":
        square.classList.add("bottom-right-wall");
        break;
      case "%":
        square.classList.add("left-door");
        break;
      case "^":
        square.classList.add("top-door");
        break;
      case "$":
        square.classList.add("stairs");
        break;
      case ")":
        square.classList.add("lanterns");
        break;
      case "(":
        square.classList.add("fire-pot");
        break;
      case "*":
        createSlicer(x, y);
        break;
      case "}":
        createSkeletor(x, y);
        break;
    }
  }

  function createPlayer() {
    const playerElement = document.createElement("div");
    playerElement.classList.add("link-going-right");
    playerElement.id = "player";
    playerElement.style.left = `${(playerPosition % width) * tileSize}px`;
    playerElement.style.top = `${Math.floor(playerPosition / width) * tileSize}px`;
    grid.appendChild(playerElement);
  }

  function createHealthBar(maxHp, x, y) {
    const bar = document.createElement("div");
    bar.classList.add("health-bar");
    bar.style.left = `${x * tileSize + 2}px`;
    bar.style.top = `${y * tileSize - 8}px`;
    for (let i = 0; i < maxHp; i++) {
      const pip = document.createElement("div");
      pip.classList.add("hp-pip");
      bar.appendChild(pip);
    }
    grid.appendChild(bar);
    return bar;
  }

  function updateHealthBar(enemy) {
    const pips = enemy.healthBar.querySelectorAll(".hp-pip");
    pips.forEach((pip, i) => {
      pip.classList.toggle("hp-pip-empty", i >= enemy.hp);
    });
  }

  function syncHealthBar(enemy) {
    enemy.healthBar.style.left = `${enemy.x * tileSize + 2}px`;
    enemy.healthBar.style.top = `${enemy.y * tileSize - 8}px`;
  }

  function createSlicer(x, y) {
    const slicerElement = document.createElement("div");
    slicerElement.classList.add("slicer");
    slicerElement.style.left = `${x * tileSize}px`;
    slicerElement.style.top = `${y * tileSize}px`;

    const maxHp = 2 + Math.floor(level / 2);
    const healthBar = createHealthBar(maxHp, x, y);

    const slicer = {
      x,
      y,
      direction: -1,
      type: "slicer",
      hp: maxHp,
      maxHp,
      healthBar,
      element: slicerElement,
    };

    enemies.push(slicer);
    grid.appendChild(slicerElement);
  }

  function createSkeletor(x, y) {
    const skeletorElement = document.createElement("div");
    skeletorElement.classList.add("skeletor");
    skeletorElement.style.left = `${x * tileSize}px`;
    skeletorElement.style.top = `${y * tileSize}px`;

    const maxHp = 3 + Math.floor(level / 2);
    const healthBar = createHealthBar(maxHp, x, y);

    const skeletor = {
      x,
      y,
      direction: -1,
      timer: Math.random() * 5,
      type: "skeletor",
      hp: maxHp,
      maxHp,
      healthBar,
      element: skeletorElement,
    };

    enemies.push(skeletor);
    grid.appendChild(skeletorElement);
  }

  function movePlayer(direction) {
    const playerElement = document.getElementById("player");
    let newPosition = playerPosition;

    switch (direction) {
      case "left":
        if (playerPosition % width !== 0) newPosition = playerPosition - 1;
        playerElement.className = "link-going-left";
        playerDirection = "left";
        break;
      case "right":
        if (playerPosition % width !== width - 1)
          newPosition = playerPosition + 1;
        playerElement.className = "link-going-right";
        playerDirection = "right";
        break;
      case "up":
        if (playerPosition - width >= 0) newPosition = playerPosition - width;
        playerElement.className = "link-going-up";
        playerDirection = "up";
        break;
      case "down":
        if (playerPosition + width < width * 9)
          newPosition = playerPosition + width;
        playerElement.className = "link-going-down";
        playerDirection = "down";
        break;
    }
    if (canMoveTo(newPosition)) {
      const square = squares[newPosition];
      if (square.classList.contains("left-door")) {
        square.classList.remove("left-door");
      }

      if (
        square.classList.contains("top-door") ||
        square.classList.contains("stairs")
      ) {
        if (enemies.length === 0) {
          nextLevel();
        } else {
          showEnemiesRemainingMessage();
        }
        return;
      }
      playerPosition = newPosition;
      playerElement.style.left = `${(playerPosition % width) * tileSize}px`;
      playerElement.style.top = `${Math.floor(playerPosition / width) * tileSize}px`;
      checkPlayerEnemyCollision();
    }
  }

  function canMoveTo(position) {
    if (position < 0 || position >= squares.length) return false;
    const square = squares[position];
    return (
      !square.classList.contains("left-wall") &&
      !square.classList.contains("right-wall") &&
      !square.classList.contains("top-wall") &&
      !square.classList.contains("bottom-wall") &&
      !square.classList.contains("top-left-wall") &&
      !square.classList.contains("top-right-wall") &&
      !square.classList.contains("bottom-left-wall") &&
      !square.classList.contains("bottom-right-wall") &&
      !square.classList.contains("lanterns") &&
      !square.classList.contains("fire-pot")
    );
  }

  function spawnKaboom() {
    let kaboomX = playerPosition % width;
    let kaboomY = Math.floor(playerPosition / width);

    switch (playerDirection) {
      case "left":
        kaboomX -= 1;
        break;
      case "right":
        kaboomX += 1;
        break;
      case "up":
        kaboomY -= 1;
        break;
      case "down":
        kaboomY += 1;
        break;
    }

    if (kaboomX >= 0 && kaboomX < width && kaboomY >= 0 && kaboomY < 9) {
      const kaboomElement = document.createElement("div");
      kaboomElement.className = "kaboom";
      kaboomElement.style.left = `${kaboomX * tileSize}px`;
      kaboomElement.style.top = `${kaboomY * tileSize}px`;
      grid.appendChild(kaboomElement);

      checkKaboomEnemyCollision(kaboomX, kaboomY);

      setTimeout(() => {
        if (kaboomElement.parentNode) {
          kaboomElement.parentNode.removeChild(kaboomElement);
        }
      }, 1000);
    }
  }

  function checkKaboomEnemyCollision(kaboomX, kaboomY) {
    for (let i = enemies.length - 1; i >= 0; i--) {
      const enemy = enemies[i];
      const enemyX = Math.round(enemy.x);
      const enemyY = Math.round(enemy.y);

      if (enemyX === kaboomX && enemyY === kaboomY) {
        enemy.hp--;
        if (enemy.hp <= 0) {
          // Enemy dies
          if (enemy.element.parentNode) {
            enemy.element.parentNode.removeChild(enemy.element);
          }
          if (enemy.healthBar.parentNode) {
            enemy.healthBar.parentNode.removeChild(enemy.healthBar);
          }
          enemies.splice(i, 1);
          score++;
          updateDisplays();
        } else {
          // Enemy hit but survives — flash red and update health bar
          updateHealthBar(enemy);
          enemy.element.classList.add("hit-flash");
          setTimeout(() => {
            if (enemy.element) enemy.element.classList.remove("hit-flash");
          }, 300);
        }
        break;
      }
    }
  }

  function checkPlayerEnemyCollision() {
    const playerX = playerPosition % width;
    const playerY = Math.floor(playerPosition / width);

    for (const enemy of enemies) {
      const enemyX = Math.round(enemy.x);
      const enemyY = Math.round(enemy.y);

      if (enemyX === playerX && enemyY === playerY) {
        gameOver();
        return;
      }
    }
  }

  function moveEnemies(deltaTime) {
    const speedMult =
      speedMultipliers[level] || speedMultipliers[speedMultipliers.length - 1];
    for (const enemy of enemies) {
      if (enemy.type === "slicer") {
        moveSlicer(enemy, deltaTime, speedMult);
      } else if (enemy.type === "skeletor") {
        moveSkeletor(enemy, deltaTime, speedMult);
      }
    }
  }

  function moveSlicer(slicer, deltaTime, speedMult) {
    const speed = 2 * deltaTime * speedMult;
    const newX = slicer.x + slicer.direction * speed;
    const y = Math.round(slicer.y);

    if (newX < 0 || newX >= width || isWall(Math.round(newX), y)) {
      slicer.direction *= -1;
    } else {
      slicer.x = newX;
    }
    slicer.element.style.left = `${slicer.x * tileSize}px`;
    syncHealthBar(slicer);
  }

  function moveSkeletor(skeletor, deltaTime, speedMult) {
    const speed = 1.5 * deltaTime * speedMult;
    skeletor.timer -= deltaTime;
    if (skeletor.timer <= 0) {
      skeletor.direction *= -1;
      skeletor.timer = Math.random() * 5;
    }

    const newY = skeletor.y + skeletor.direction * speed;
    const x = Math.round(skeletor.x);

    if (newY < 0 || newY >= 9 || isWall(x, Math.round(newY))) {
      skeletor.direction *= -1;
    } else {
      skeletor.y = newY;
    }
    skeletor.element.style.top = `${skeletor.y * tileSize}px`;
    syncHealthBar(skeletor);
  }

  function isWall(x, y) {
    const position = y * width + x;
    if (position < 0 || position >= squares.length) return true;
    const square = squares[position];
    return (
      square.classList.contains("left-wall") ||
      square.classList.contains("right-wall") ||
      square.classList.contains("top-wall") ||
      square.classList.contains("bottom-wall") ||
      square.classList.contains("top-left-wall") ||
      square.classList.contains("top-right-wall") ||
      square.classList.contains("bottom-left-wall") ||
      square.classList.contains("bottom-right-wall") ||
      square.classList.contains("lanterns") ||
      square.classList.contains("fire-pot")
    );
  }

  function updateDisplays() {
    scoreDisplay.innerHTML = score;
    levelDisplay.innerHTML = level + 1;
    enemyDisplay.innerHTML = enemies.length;
  }

  function nextLevel() {
    if (level >= maps.length - 1) {
      gameRunning = false;
      showTemporaryMessage(`🏆 You Win! Final Score: ${score}`, "gold", 5000);
      return;
    }
    level++;
    showTemporaryMessage(`Level ${level + 1}!`, "#00ffcc", 1500);
    setTimeout(() => createBoard(), 600);
  }

  function showEnemiesRemainingMessage() {
    grid.style.filter = "hue-rotate(0deg) saturate(2) brightness(1.5)";
    grid.style.boxShadow = "0 0 20px red";

    setTimeout(() => {
      grid.style.filter = "";
      grid.style.boxShadow = "";
    }, 300);

    showTemporaryMessage("Defeat all enemies first!", "red", 2000);
  }

  function showTemporaryMessage(message, color, duration) {
    const existingMessage = document.getElementById("temp-message");
    if (existingMessage) existingMessage.remove();

    const messageElement = document.createElement("div");
    messageElement.id = "temp-message";
    messageElement.textContent = message;
    messageElement.style.color = color;
    grid.appendChild(messageElement);

    setTimeout(() => {
      if (messageElement.parentNode) {
        messageElement.remove();
      }
    }, duration);
  }

  document.addEventListener("keydown", (e) => {
    if (!gameRunning) return;

    switch (e.code) {
      case "ArrowLeft":
        e.preventDefault();
        movePlayer("left");
        break;
      case "ArrowRight":
        e.preventDefault();
        movePlayer("right");
        break;
      case "ArrowUp":
        e.preventDefault();
        movePlayer("up");
        break;
      case "ArrowDown":
        e.preventDefault();
        movePlayer("down");
        break;
      case "Space":
        e.preventDefault();
        spawnKaboom();
        break;
    }
  });

  let lastTime = 0;
  let animationId;

  function gameLoop(currentTime) {
    const deltaTime = (currentTime - lastTime) / 1000;
    lastTime = currentTime;
    if (gameRunning && deltaTime < 0.1) {
      moveEnemies(deltaTime);
      checkPlayerEnemyCollision();
    }
    animationId = requestAnimationFrame(gameLoop);
  }

  function gameOver() {
    gameRunning = false;
    showTemporaryMessage(`Game Over! Final Score: ${score}`, "white", 3000);
  }

  createBoard();
  animationId = requestAnimationFrame(gameLoop);
});
