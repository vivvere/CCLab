let hallway;
let hallImages = [];
let monsterImg;
let realMonsterImg;

// Audio
let ambience;
let footsteps;
let heartbeat;
let jumpscareSound;
let doorSound;

// Player
let battery = 100;
let stamina = 100;
let lightOn = false;
let running = false;
let exhausted = false;

// Monster
let monsterDistance = 3000;
let monsterSpeed = 145;
let speedChangeTime = 0;

// Hallways
let hallNumber = 1;
let hallLengths = [150, 175, 165, 190];
let doorSides = [-0.75, 0.8, -0.55, 0.95];

// Game states
let started = false;
let caught = false;
let ending = false;
let escaped = false;
let scareZoom = 1;
let endingStart = 0;
let doorPlayed = false;

// Door game
let puzzleOpen = false;
let sequence = [];
let puzzleStep = 0;
let showSequenceUntil = 0;
let wrongCell = -1;
let wrongUntil = 0;

async function setup() {
  createCanvas(1000, 600);

  // Load images
  hallImages[0] = await loadImage("assets/horrorimg.jpg");
  hallImages[1] = await loadImage("assets/horrorimg2.jpg");
  hallImages[2] = await loadImage("assets/horrorimg3.jpg");
  hallImages[3] = await loadImage("assets/horrorimg4.jpg");

  monsterImg = await loadImage("assets/monster.jpg");
  realMonsterImg = await loadImage("assets/realmonster.jpg");

  // Load sounds
  ambience = new Audio("assets/ambience.wav");
  footsteps = new Audio("assets/Footsteps.ogg");
  heartbeat = new Audio("assets/heartbeat.mp3");
  jumpscareSound = new Audio("assets/jumpscare.mp3");
  doorSound = new Audio("assets/door.mp3");

  // Looping sounds
  ambience.loop = true;
  footsteps.loop = true;
  heartbeat.loop = true;

  // Starting volumes
  ambience.volume = 0.35;
  footsteps.volume = 0;
  heartbeat.volume = 0;
  jumpscareSound.volume = 0.6;
  doorSound.volume = 0.5;

  jumpscareSound.preload = "auto";
  doorSound.preload = "auto";

  jumpscareSound.load();
  doorSound.load();

  hallway = new Hallway();
}

function draw() {
  background(0);

  if (hallway) {
    // Ending
    if (ending) {
      showEnding();
    }

    // Jumpscare
    else if (caught) {
      jumpscare();
    }

    // Gameplay
    else {
      let dt = min(deltaTime / 1000, 0.05);

      if (started) {
        movePlayer(dt);
        moveMonster(dt);
        updateAudio();
      }

      hallway.show();

      flashlightOn();
      showHUD();

      if (puzzleOpen) {
        doorGame();
      }

      // Monster catches player
      if (monsterDistance <= 0) {
        catchPlayer();
      }
    }
  }
}

class Hallway {
  constructor() {
    this.distance = 0;
    this.side = 0;
    this.length = hallLengths[hallNumber - 1];
    this.doorSide = doorSides[hallNumber - 1];
  }

  move(speed) {
    this.distance = min(this.length, this.distance + speed);
  }

  moveBack(speed) {
    this.distance = max(0, this.distance - speed);
  }

  moveLeft(dt) {
    this.side = max(-1, this.side - dt);
  }

  moveRight(dt) {
    this.side = min(1, this.side + dt);
  }

  show() {
    let img = hallImages[hallNumber - 1];

    let zoom = 1.32 + this.distance * 0.013;
    let imgScale = max(width / img.width, height / img.height);

    let imgW = img.width * imgScale * zoom;
    let imgH = img.height * imgScale * zoom;

    let imgX = width / 2 - imgW / 2;
    let imgY = height / 2 - imgH / 2;

    imgX -= this.side * min(230, (imgW - width) / 2);
    imgY += this.distance * 0.55;

    imgY = constrain(imgY, height - imgH, 0);

    image(img, imgX, imgY, imgW, imgH);

    if (this.distance >= this.length - 45) {
      this.showDoor();
    }
  }

  showDoor() {
    let x = width / 2 + (this.doorSide - this.side) * 345;

    let h = map(this.distance, this.length - 45,
      this.length, 85, 200);

    let w = h * 0.55;
    let y = height / 2 + 85 - h;

    // Door
    stroke(100);
    strokeWeight(2);
    fill(15);
    rect(x - w / 2, y, w, h);

    // Light above door
    noStroke();
    fill(150, 30, 30);
    rect(x - w / 2, y - 14, w, 10);

    // Door handle
    fill(170);
    circle(x + w * 0.32, y + h * 0.57, 7);
  }

  canOpen() {
    return this.distance >= this.length - 1 &&
      abs(this.side - this.doorSide) < 0.25;
  }
}

function movePlayer(dt) {
  running = false;
  lightOn = false;

  // Player cannot move during the door game
  if (!puzzleOpen) {

    // Sprinting
    if (keyIsDown("Shift") && keyIsDown("KeyW") &&
        !keyIsDown("KeyS") && !exhausted &&
        hallway.distance < hallway.length) {
      running = true;
    }

    // Player movement
    if (keyIsDown("KeyW") && !keyIsDown("KeyS")) {
      if (running) {
        hallway.move(43 * dt);
      } else {
        hallway.move(23 * dt);
      }
    }

    if (keyIsDown("KeyS") && !keyIsDown("KeyW")) {
      hallway.moveBack(23 * dt);
    }

    if (keyIsDown("KeyA")) {
      hallway.moveLeft(dt);
    }

    if (keyIsDown("KeyD")) {
      hallway.moveRight(dt);
    }

    // Flashlight battery
    if (keyIsDown("Space") && battery > 0) {
      lightOn = true;
      battery -= 5 * dt;
    }
  }

  // Stamina
  if (running) {
    stamina -= 25 * dt;
  } else {
    stamina += 17 * dt;
  }

  battery = constrain(battery, 0, 100);
  stamina = constrain(stamina, 0, 100);

  if (stamina <= 0) {
    exhausted = true;
  } else if (stamina >= 25) {
    exhausted = false;
  }
}

function flashlightOn() {
  let ctx = drawingContext;
  ctx.save();

  // Circular flashlight
  if (lightOn) {
    let light = ctx.createRadialGradient(
      mouseX, mouseY, 35,
      mouseX, mouseY, 150
    );

    light.addColorStop(0, "rgba(0,0,0,0)");
    light.addColorStop(0.6, "rgba(0,0,0,0.1)");
    light.addColorStop(1, "rgba(0,0,0,0.9)");

    ctx.fillStyle = light;
  } else {
    ctx.fillStyle = "rgba(0,0,0,0.9)";
  }

  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function moveMonster(dt) {
  // Random speed for monster
  if (millis() >= speedChangeTime) {
    monsterSpeed = random(85, 175);

    // Monster gets faster each hallway
    monsterSpeed += (hallNumber - 1) * 15;

    // Sometimes the monster approaches suddenly
    if (random(1) < 0.25) {
      monsterSpeed += random(100, 175);
    }

    speedChangeTime = millis() + random(1400, 3500);
  }

  monsterDistance -= monsterSpeed * dt;

  // Gain distance by moving forward
  if (!puzzleOpen) {
    if (keyIsDown("KeyW") && !keyIsDown("KeyS") &&
        hallway.distance < hallway.length) {
      if (running) {
        monsterDistance += 225 * dt;
      } else {
        monsterDistance += 65 * dt;
      }
    }

    // Moving backwards brings monster closer
    if (keyIsDown("KeyS") && !keyIsDown("KeyW")) {
      monsterDistance -= 35 * dt;
    }
  }

  monsterDistance = constrain(monsterDistance, 0, 4000);
}

function showHUD() {
  noStroke();
  fill(255);
  textFont("Arial");
  textSize(14);
  textAlign(LEFT, CENTER);

  // Monster distance
  text(floor(monsterDistance) + " cm away.", 15, 20);

  // Battery
  textSize(12);
  text("Battery", 15, 49);

  noFill();
  stroke(255);
  strokeWeight(1);
  rect(80, 42, 104, 14);

  noStroke();
  fill(255);
  rect(185, 46, 3, 6);

  // Battery segments
  for (let i = 0; i < 4; i++) {
    let charge = constrain(battery - i * 25, 0, 25);

    rect(83 + i * 25, 45, charge / 25 * 22, 8);
  }

  // Stamina
  text("Stamina", 15, 77);

  fill(65);
  rect(80, 75, 108, 3);

  fill(255);
  rect(80, 75, stamina * 1.08, 3);

  // Door interaction
  if (hallway.canOpen() && !puzzleOpen) {
    textAlign(CENTER, CENTER);
    textSize(18);
    text("E", width / 2, height / 2);
  }
}

function updateAudio() {
  // Footsteps get louder
  footsteps.volume = constrain(
    map(monsterDistance, 3000, 0, 0, 0.8),
    0, 0.8
  );

  // Footsteps get faster
  footsteps.playbackRate = constrain(
    map(monsterSpeed, 85, 350, 0.8, 1.4),
    0.8, 1.4
  );

  // Heartbeat gets louder
  heartbeat.volume = constrain(
    map(monsterDistance, 2000, 0, 0, 0.75),
    0, 0.75
  );

  // Heartbeat gets faster
  heartbeat.playbackRate = constrain(
    map(monsterDistance, 2000, 0, 1, 1.6),
    1, 1.6
  );

  // Ambience becomes quieter
  ambience.volume = constrain(
    map(monsterDistance, 3000, 0, 0.35, 0.1),
    0.1, 0.35
  );
}

function openDoorGame() {
  puzzleOpen = true;

  sequence = [];
  puzzleStep = 0;
  wrongCell = -1;

  let count = 3;

  // Harder puzzles in later hallways
  if (hallNumber > 2) {
    count = 4;
  }

  // Generate random sequence
  while (sequence.length < count) {
    let number = floor(random(9));

    if (!sequence.includes(number)) {
      sequence.push(number);
    }
  }

  showSequenceUntil = millis() + 2500;
}

function doorGame() {
  noStroke();

  // 3x3 grid
  for (let i = 0; i < 9; i++) {
    let x = 375 + (i % 3) * 85;
    let y = 175 + floor(i / 3) * 85;

    let order = sequence.indexOf(i);

    // Wrong button
    if (i === wrongCell && millis() < wrongUntil) {
      fill(150, 30, 30);
    }

    // Correct button
    else if (order >= 0 && order < puzzleStep) {
      fill(70, 130, 70);
    }

    // Buttons to memorize
    else if (millis() < showSequenceUntil && order >= 0) {
      fill(255);
    }

    else {
      fill(45);
    }

    rect(x, y, 80, 80);

    // Show numbers for 2.5 seconds
    if (millis() < showSequenceUntil && order >= 0) {
      fill(0);
      textAlign(CENTER, CENTER);
      textSize(24);
      text(order + 1, x + 40, y + 40);
    }
  }
}

function clickPuzzle() {
  if (millis() >= showSequenceUntil) {

    for (let i = 0; i < 9; i++) {
      let x = 375 + (i % 3) * 85;
      let y = 175 + floor(i / 3) * 85;

      if (mouseX >= x && mouseX <= x + 80 &&
          mouseY >= y && mouseY <= y + 80) {

        // Correct button
        if (i === sequence[puzzleStep]) {
          puzzleStep++;

          if (puzzleStep === sequence.length) {
            nextHall();
          }
        }

        // Wrong button
        else {
          monsterDistance = max(0, monsterDistance - 280);

          wrongCell = i;
          wrongUntil = millis() + 500;

          puzzleStep = 0;
          showSequenceUntil = millis() + 2500;

          if (monsterDistance <= 0) {
            catchPlayer();
          }
        }
      }
    }
  }
}

function nextHall() {
  puzzleOpen = false;

  // Final exit
  if (hallNumber === hallImages.length) {
    escaped = true;
    ending = true;

    ambience.pause();
    footsteps.pause();
    heartbeat.pause();
    doorSound.pause();
  }

  // Next hallway
  else {
    doorSound.currentTime = 0;
    playAudio(doorSound);

    hallNumber++;
    hallway = new Hallway();

    // Gain distance from monster
    monsterDistance = min(4000, monsterDistance + 1000);

    stamina = min(100, stamina + 35);

    speedChangeTime = 0;
  }
}

function catchPlayer() {
  caught = true;
  puzzleOpen = false;

  // Stop chase audio
  ambience.pause();
  footsteps.pause();
  heartbeat.pause();
  doorSound.pause();

  // Skip initial silence
  jumpscareSound.currentTime = 0.3;
  playAudio(jumpscareSound);
}

function jumpscare() {
  background(0);

  scareZoom += 0.04;

  let imgW = width * scareZoom;
  let imgH = height * scareZoom;

  let imgX = width / 2 - imgW / 2;
  let imgY = height / 2 - imgH / 2;

  // Camera shake
  imgX += random(-35, 35);
  imgY += random(-35, 35);

  image(monsterImg, imgX, imgY, imgW, imgH);

  // Transition to ending
  if (scareZoom >= 3) {
    ending = true;
    endingStart = millis();

    jumpscareSound.pause();
  }
}

function showEnding() {
  background(0);

  let elapsed = millis() - endingStart;

  fill(255);
  noStroke();
  textSize(18);
  textFont("monospace");
  textAlign(CENTER, CENTER);

  // Winning ending
  if (escaped) {
    text("You made it out.", width / 2, height / 2);
  }

  // Losing ending
  else {
    if (elapsed >= 3000) {
      image(realMonsterImg, 0, 0, width, height);

      if (!doorPlayed) {
        doorSound.currentTime = 0;
        playAudio(doorSound);
        doorPlayed = true;
      }
    }

    if (elapsed >= 5000) {
      text("He's closer than you think.",
        width / 2, height - 50);
    }
  }
}

function keyPressed() {
  startGame();

  // Open door
  if (key.toLowerCase() === "e" && hallway &&
      !caught && !ending && !puzzleOpen) {

    if (hallway.canOpen()) {
      openDoorGame();
    }
  }

  // Restart game
  if (key.toLowerCase() === "r" && ending) {
    location.reload();
  }

  // Prevent spacebar from scrolling the page
  if (key === " ") {
    return false;
  }
}

function mousePressed() {
  startGame();

  if (puzzleOpen && !caught && !ending) {
    clickPuzzle();
  }
}

function startGame() {
  if (!started && hallway) {
    started = true;

    playAudio(ambience);
    playAudio(footsteps);
    playAudio(heartbeat);
  }
}

function playAudio(sound) {
  sound.play().catch(error => console.log(error));
}