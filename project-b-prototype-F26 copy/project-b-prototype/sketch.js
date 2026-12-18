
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
  textFont("Arial");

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

  ambience.loop = true;
  footsteps.loop = true;
  heartbeat.loop = true;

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

  if (!hallway) {
    return;
  }

  if (!started) {
    showStartScreen();
  }
  else if (ending) {
    showEnding();
  }
  else if (caught) {
    jumpscare();
  }
  else {
    let dt = min(deltaTime / 1000, 0.05);

    movePlayer(dt);
    moveMonster(dt);
    updateAudio();

    hallway.show();
    flashlightOn(dt);
    showHUD();

    if (puzzleOpen) {
      doorGame();
    }

    if (monsterDistance <= 0) {
      catchPlayer();
    }
  }
}

function showStartScreen() {
  background(0);
  fill(255);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(16);

  text("W and S to move forward and backward", 500, 130);
  text("A and D to move left and right", 500, 160);
  text("Hold SHIFT to run", 500, 190);
  text("Hold SPACE to use your flashlight", 500, 220);
  text("Move your mouse to aim the flashlight", 500, 250);
  text("Press E to open doors", 500, 280);

  text("Remember the order of the numbers to unlock each door.", 500, 340);
  text("Try to escape before the monster reaches you.", 500, 370);
  text("Your flashlight has a limited battery.", 500, 400);

  text("Click anywhere to start", 500, 490);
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
    let h = map(this.distance, this.length - 45, this.length, 85, 200);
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

  if (!puzzleOpen) {
    if (keyIsDown("KeyW") && !keyIsDown("KeyS")) {

      if (keyIsDown("Shift") && !exhausted &&
          hallway.distance < hallway.length) {
        running = true;
        hallway.move(43 * dt);
      }
      else {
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
  }

  // Stamina
  if (running) {
    stamina -= 25 * dt;
  }
  else {
    stamina += 17 * dt;
  }

  stamina = constrain(stamina, 0, 100);

  if (stamina <= 0) {
    exhausted = true;
  }
  else if (stamina >= 25) {
    exhausted = false;
  }
}

function flashlightOn(dt) {
  let ctx = drawingContext;
  ctx.save();

  if (started && !puzzleOpen &&
      keyIsDown("Space") && battery > 0) {

    battery = max(0, battery - 5 * dt);

    let light = ctx.createRadialGradient(
      mouseX, mouseY, 35,
      mouseX, mouseY, 150
    );

    light.addColorStop(0, "rgba(0,0,0,0)");
    light.addColorStop(0.6, "rgba(0,0,0,0.1)");
    light.addColorStop(1, "rgba(0,0,0,0.9)");

    ctx.fillStyle = light;
  }
  else {
    ctx.fillStyle = "rgba(0,0,0,0.9)";
  }

  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function moveMonster(dt) {
  // Random speed for monster
  if (millis() >= speedChangeTime) {
    monsterSpeed = random(85, 175);

    // Monster becomes faster
    monsterSpeed += (hallNumber - 1) * 15;

    // Sudden acceleration
    if (random(1) < 0.25) {
      monsterSpeed += random(100, 175);
    }

    speedChangeTime = millis() + random(1400, 3500);
  }

  monsterDistance -= monsterSpeed * dt;

  if (!puzzleOpen) {
    if (keyIsDown("KeyW") && !keyIsDown("KeyS") &&
        hallway.distance < hallway.length) {

      if (running) {
        monsterDistance += 225 * dt;
      }
      else {
        monsterDistance += 65 * dt;
      }
    }

    if (keyIsDown("KeyS") && !keyIsDown("KeyW")) {
      monsterDistance -= 35 * dt;
    }
  }

  monsterDistance = constrain(monsterDistance, 0, 4000);
}

function showHUD() {
  noStroke();
  fill(255);
  textSize(14);
  textAlign(LEFT, CENTER);
  text(floor(monsterDistance) + " cm away.", 15, 20);

  // Battery
  textSize(12);
  text("Battery", 15, 49);

  noFill();
  stroke(255);
  strokeWeight(1);
  rect(80, 42, 100, 14);

  noStroke();
  fill(255);
  rect(183, 46, 3, 6);
  rect(83, 45, battery * 0.94, 8);

  // Stamina
  text("Stamina", 15, 77);

  fill(65);
  rect(80, 75, 106, 3);

  fill(255);
  rect(80, 75, stamina * 1.06, 3);

  if (hallway.canOpen() && !puzzleOpen) {
    textAlign(CENTER, CENTER);
    textSize(18);
    text("E", width / 2, height / 2);
  }

  // Controls
  textAlign(LEFT, CENTER);
  textSize(12);
  fill(180);

  text("WASD - Move", 15, 520);
  text("Shift - Run", 15, 540);
  text("Space - Flashlight", 15, 560);
  text("E - Open door", 15, 580);
}

function updateAudio() {
  // Footsteps
  footsteps.volume = constrain(
    map(monsterDistance, 3000, 0, 0, 0.8), 0, 0.8
  );

  footsteps.playbackRate = constrain(
    map(monsterSpeed, 85, 350, 0.8, 1.4), 0.8, 1.4
  );

  // Heartbeat
  heartbeat.volume = constrain(
    map(monsterDistance, 2000, 0, 0, 0.75), 0, 0.75
  );

  heartbeat.playbackRate = constrain(
    map(monsterDistance, 2000, 0, 1, 1.6), 1, 1.6
  );

  // Ambience
  ambience.volume = constrain(
    map(monsterDistance, 3000, 0, 0.35, 0.1), 0.1, 0.35
  );
}

function openDoorGame() {
  puzzleOpen = true;
  sequence = [];
  puzzleStep = 0;
  wrongCell = -1;

  let count = 3;

  if (hallNumber > 2) {
    count = 4;
  }

  // Random sequence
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
  let memorizing = millis() < showSequenceUntil;

  for (let i = 0; i < 9; i++) {
    let x = 375 + (i % 3) * 85;
    let y = 175 + floor(i / 3) * 85;

    let order = sequence.indexOf(i);

    fill(45);

    if (memorizing && order >= 0) {
      fill(255);
    }

    if (order >= 0 && order < puzzleStep) {
      fill(70, 130, 70);
    }

    if (i === wrongCell && millis() < wrongUntil) {
      fill(150, 30, 30);
    }

    rect(x, y, 80, 80);

    if (memorizing && order >= 0) {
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

  if (hallNumber === hallImages.length) {
    escaped = true;
    ending = true;
    stopAudio();
  }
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

  stopAudio();

  jumpscareSound.currentTime = 0.3;
  playAudio(jumpscareSound);
}

function jumpscare() {
  scareZoom += 0.04;

  let imgW = width * scareZoom;
  let imgH = height * scareZoom;

  let imgX = width / 2 - imgW / 2;
  let imgY = height / 2 - imgH / 2;

  // Camera shake
  imgX += random(-35, 35);
  imgY += random(-35, 35);

  image(monsterImg, imgX, imgY, imgW, imgH);

  if (scareZoom >= 3) {
    ending = true;
    endingStart = millis();
    jumpscareSound.pause();
  }
}

function showEnding() {
  let elapsed = millis() - endingStart;

  fill(255);
  noStroke();
  textSize(18);
  textFont("monospace");
  textAlign(CENTER, CENTER);

  if (escaped) {
    text("You made it out.", width / 2, height / 2);
  }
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
      text("He's closer than you think.", width / 2, height - 50);
    }
  }
}

function keyPressed() {
  if (!started) {
    return false;
  }

  if (key === "e" || key === "E") {
    if (hallway && !caught && !ending && !puzzleOpen) {
      if (hallway.canOpen()) {
        openDoorGame();
      }
    }
  }

  if ((key === "r" || key === "R") && ending) {
    location.reload();
  }

  if (key === " ") {
    return false;
  }
}

function mousePressed() {
  if (!started) {
    startGame();
    return;
  }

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

function stopAudio() {
  ambience.pause();
  footsteps.pause();
  heartbeat.pause();
  doorSound.pause();
}

function playAudio(sound) {
  sound.play().catch(error => console.log(error));
}
