let hallway;
let horrorImg;

async function setup() {
  createCanvas(1000, 600);
  horrorImg = await loadImage("assets/horrorimg.jpg");
  hallway = new Hallway();
}

function draw() {
  background(0);

  if (keyIsDown('w')) {
    hallway.move();
  }

  if (keyIsDown('s')) {
    hallway.moveBack();
  }

  hallway.show();
}

class Hallway {
  constructor() {
    this.distance = 0;
  }

  move() {
    if (this.distance < 100) {
      this.distance += 0.5;
    }
  }

  moveBack() {
    if (this.distance > 0) {
      this.distance -= 0.5;
    }
  }

  show() {
    let zoom = 1 + this.distance * 0.02;

    let imgW = width * zoom;
    let imgH = height * zoom*1.3;

    let imgX = width / 2 - imgW / 2;
    let imgY = height / 2 - imgH / 2;

    image(horrorImg, imgX, imgY, imgW, imgH);
  }
}