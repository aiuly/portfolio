// Walk to My Matcha
// One matcha a day, always before 4 PM.
// random day -> mood, cafe, obstacles

//how to make user feel like yourself - think more about design elemtns - ritual - elements of how the ritual makes you feel , not just through text but like the interaction that comes after , i feel better
//what users can feel

let scene = 1; // 1 start, 2 walk, 3 cafe, 4 sip,
               // 5 end, 6 too late, 7 walk back
let myImage;      // start screen photo
let cnv;          // the canvas
let startButton;  // button

// TODAY
let cafes = [];   // 3 cafes
let today;        // today's cafe
let todayName;    // day name
let todayIndex;   // 0-4
let cloudX = 0;   // clouds
let dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
let dayCafe = [0, 0, 1, 1, 2]; // mon/tue sorate, wed/thu choji, fri rok

// WALK
let obstacles = [];  // like the cars
let obstacleNum = 8;
let laneY = [70, 125, 180, 235, 290]; // street lanes

let cup1;            // me
let clock;           // minutes, 15 * 60 = 3pm
let message = "";
let messageTimer = 0;

// CAFE + SIP
let whisk = 0;         // 0-100
let lastWhisk = "";    // last arrow
let lastWhiskTime = 0; // time of last whisk
let whiskAngle = 0;    // whisk tilt
let fog = [];          // foggy head
let clearFrames = 0;   // pause after whisking
let sipFrames = 0;     // this sip
let drunkFrames = 0;   // total, 240 = empty
let sipCount = 0;      // sips done
let skyLevel = 0;      // 0 gray, 1 warm
let swayAngle = 0;     // cup sway
let swayDir = 1;       // 1 or -1

// FRIDAY TREAT
let bakeryName = "L'Appartement 4F";
let croissantX = 60;
let croissantY = 195;
let gotCroissant = false;
let glow = 32;        // glow size
let glowDir = 1;      // 1 or -1

// COLORS
let matcha = "#C5D8A4";
let darkMatcha = "#6B8E4E";

async function setup() {
  cnv = createCanvas(600, 400);
  textAlign(CENTER, CENTER);

  // mon / tue
  let sorate = new Cafe("Sorate", "30 E 18th St", "8 min");
  sorate.mood = "Start of the week. Head still foggy.";
  sorate.recipe = "hot matcha latte with soy milk";
  sorate.flavor = "Organic, bitter, barely sweet.";
  sorate.healed = "Okay. I can start now.";
  sorate.things = ["alarm", "email", "coffee", "bike", "taxi"];
  sorate.mySpeed = 4;     // fresh = fast
  sorate.minSpeed = 2;    // obstacle speed
  sorate.maxSpeed = 3.5;
  sorate.clockSpeed = 0.035; // closest = more time
  sorate.dim = 0;           // bright day
  sorate.weather = "sun";
  sorate.drinkColor = color(85, 135, 60);
  cafes.push(sorate);

  // wed / thu
  let choji = new Cafe("Choji", "46 E 8th St", "12 min");
  choji.mood = "Midweek. Everything is half done.";
  choji.recipe = "double matcha with soy milk";
  choji.flavor = "Double shot. Bitter first, sweet after.";
  choji.healed = "Enough to get me through Thursday.";
  choji.things = ["crit", "deadline", "crowd", "bike", "coffee"];
  choji.mySpeed = 3;
  choji.minSpeed = 1.5;
  choji.maxSpeed = 3;
  choji.clockSpeed = 0.04;
  choji.dim = 40;
  choji.weather = "cloud";
  choji.drinkColor = color(125, 175, 90);
  cafes.push(choji);

  // fri
  let rok = new Cafe("Rok", "156 7th Ave S", "15 min");
  rok.mood = "Running on four hours of sleep.";
  rok.recipe = "matcha duo with soy milk";
  rok.flavor = "The sweet, heavy one. Friday rules.";
  rok.healed = "Made it to the weekend.";
  rok.things = ["deadline", "crit", "crowd", "email", "taxi"];
  rok.mySpeed = 2;        // tired = slow
  rok.minSpeed = 1.5;
  rok.maxSpeed = 3;
  rok.clockSpeed = 0.045;    // farthest = less time
  rok.dim = 90;           // darker
  rok.weather = "rain";
  rok.drinkColor = color(165, 200, 130);
  cafes.push(rok);

  resetGame();

  // button
  startButton = createButton("CLICK TO START");
  startButton.size(200, 40);
  startButton.mousePressed(clickButton);
  startButton.style("font-family", "Courier New");
  startButton.style("font-weight", "bold");
  startButton.style("background-color", matcha);

  // start photo
  myImage = await loadImage("mmmatchas.png");
}

function draw() {
  drawingContext.shadowBlur = 0;
  textFont("Trebuchet MS");

  switch (scene) {
    case 1:
      startScene();
      break;
    case 2:
      walkScene();
      break;
    case 3:
      cafeScene();
      break;
    case 4:
      sipScene();
      break;
    case 5:
      endScene();
      break;
    case 6:
      lateScene();
      break;
    case 7:
      walkBackScene();
      break;
  }

  placeButton();
}

// SCENES

function startScene() {
  push();
  background(215, 235, 195);
  if (myImage) {
    image(myImage, 0, 0, width, height);
  }
  drawingContext.shadowColor = "black";
  drawingContext.shadowBlur = 8;
  fill(255);
  noStroke();
  textFont("Courier New");
  textStyle(BOLD);
  textSize(24);
  text("It's " + todayName + ".", width / 2, 60);
  textSize(14);
  text(today.mood, width / 2, 85);

  // cafe name, big
  textSize(13);
  text("Today's cafe", width / 2, 128);
  textSize(40);
  text(today.name, width / 2, 160);
  textSize(14);
  text(today.address + " · " + today.walk + " walk from D12", width / 2, 193);

  text("It's 3:00. One cup a day, nothing after 4.", width / 2, 226);
  text("Arrow keys to walk.", width / 2, 249);
  pop();

  // Friday mission card
  if (today.name == "Rok") {
    drawMissionCard();
  }

  drawWeekStrip(width - 75, 20);
}

function walkScene() {
  drawStreet(110);

  // goal: cafe
  drawSky();
  drawCafeFront();

  // start: D12
  noStroke();
  fill(200, 190, 175);
  rect(0, height - 55, width, 55);
  fill(80);
  textSize(16);
  text("D12", 30, height - 40);

  // obstacles
  for (let i = 0; i < obstacleNum; i++) {
    obstacles[i].body(false);
    obstacles[i].move();
    obstacles[i].checkCollision();
  }

  cup1.body();
  cup1.move(today.mySpeed);

  // rain on friday
  if (today.weather == "rain") {
    stroke(170, 190, 230);
    strokeWeight(1.5);
    for (let i = 0; i < 70; i++) {
      let x = (i * 37) % width;
      let y = (i * 53 + frameCount * 6) % height;
      line(x, y, x - 3, y + 10);
    }
    strokeWeight(1);
    stroke(0);
  }

  // mood = darker screen
  noStroke();
  fill(0, today.dim);
  rect(0, 0, width, height);

  // croissant glows
  if (today.name == "Rok") {
    if (gotCroissant == false) {
      // glow in and out
      glow = glow + 0.4 * glowDir;
      if (glow > 48) {
        glowDir = -1;
      }
      if (glow < 32) {
        glowDir = 1;
      }
      noStroke();
      fill(255, 220, 120, 90);
      ellipse(croissantX, croissantY, glow * 1.6, glow * 1.6);
      fill(255, 220, 120, 160);
      ellipse(croissantX, croissantY, glow, glow);
      drawCroissant(croissantX, croissantY);
      fill(255);
      textSize(11);
      textStyle(BOLD);
      text(bakeryName, croissantX, croissantY + 30);
      textStyle(NORMAL);
      // pick up croissant
      if (cup1.x + cup1.w / 2 > croissantX - 20 &&
          cup1.x - cup1.w / 2 < croissantX + 20 &&
          cup1.y + cup1.h / 2 > croissantY - 15 &&
          cup1.y - cup1.h / 2 < croissantY + 15) {
        gotCroissant = true;
        message = "Croissant from " + bakeryName + ".";
        messageTimer = 90;
      }
    }
    drawMissionTag(100, 28); // checklist
  }

  // clock
  clock = clock + today.clockSpeed;

  drawWeekStrip(70, 388);

  noStroke();
  textSize(14);
  fill(40);
  if (clock > 15.75 * 60) {
    fill(200, 40, 40); // red after 3:45
  }
  text("Time: " + clockText(), width - 70, 390);

  drawMessage(390);

  // got to the cafe
  if (cup1.y - cup1.h / 2 < 55) {
    if (today.name == "Rok" && gotCroissant == false) {
      cup1.y = 72; // need croissant first
      message = "Not without the croissant.";
      messageTimer = 90;
    } else {
      scene = 3;
    }
  }
  // 4pm = too late
  if (clock >= 16 * 60) {
    scene = 6;
  }
}

function cafeScene() {
  // gray -> color as i whisk
  let clearAmount= whisk / 100; // 0 foggy, 1 clear
  background(245, 230, 205);
  noStroke();
  fill(170, 120, 80);
  rect(0, 300, width, 100); // counter

  // ordering
  fill(255);
  rect(20, 20, 420, 36, 10);
  rect(260, 64, 320, 36, 10);
  fill(60, 40, 20);
  textSize(14);
  text("Me: Can I get a " + today.recipe + "?", 230, 38);
  text(today.name + ": Sure. Whisk it yourself.", 420, 82);

  // cup fills up
  let level = (whisk / 100) * 74;
  noStroke();
  fill(today.drinkColor);
  rect(width / 2 - 28, 248 - level, 56, level, 0, 0, 10, 10);
  drawEmptyGlass(width / 2, 210);

  // whisk tilts left / right
  let target = 0;
  if (lastWhisk == "left") {
    target = -0.35;
  }
  if (lastWhisk == "right") {
    target = 0.35;
  }
  // tilt slowly
  if (whiskAngle < target - 0.05) {
    whiskAngle = whiskAngle + 0.07;
  }
  if (whiskAngle > target + 0.05) {
    whiskAngle = whiskAngle - 0.07;
  }

  push();
  translate(width / 2, 105); // hold point
  rotate(whiskAngle);
  stroke(150, 120, 70);
  strokeWeight(2);
  for (let k = -3; k <= 3; k++) {
    line(0, 20, k * 4, 60); // whisk bristles
  }
  fill(150, 120, 70);
  rect(-4, 0, 8, 22); // handle
  pop();

  // gray layer fades
  noStroke();
  fill(190, 200 * (1 - clearAmount));
  rect(0, 0, width, height);

  // fog
  for (let i = 0; i < fog.length; i++) {
    fog[i].move();
    fog[i].body(1 - clearAmount);
  }

  // text
  noStroke();
  fill(60, 40, 20);
  textSize(15);
  if (whisk < 35) {
    text("LEFT, RIGHT, LEFT, RIGHT. Slowly. (" + whisk + "%)", width / 2, 325);
  } else if (whisk < 70) {
    text("Almost. (" + whisk + "%)", width / 2, 325);
  } else {
    text(today.flavor, width / 2, 325);
  }

  // dark fades
  fill(0, today.dim * (1 - whisk / 100));
  rect(0, 0, width, height);

  drawMessage(365);

  // done, wait a bit
  if (whisk >= 100) {
    clearFrames = clearFrames + 1;
    if (clearFrames > 90) { // 1.5 sec
      scene = 4;
    }
  }
}

function sipScene() {
  // 1 sip = 60 frames, 4 sips
  let drinking = keyIsDown(UP_ARROW) && drunkFrames < 240;

  if (drinking) {
    // hold up = drink
    if (sipFrames < 60) {
      sipFrames = sipFrames + 1;
      drunkFrames = drunkFrames + 1;
    }
  } else {
    // let go
    if (sipFrames > 10) {
      sipCount = sipCount + 1;
    }
    sipFrames = 0;
    // sky warms while looking
    if (skyLevel < drunkFrames / 240) {
      skyLevel = skyLevel + 0.005;
    }
  }

  let drinkLeft = 1 - drunkFrames / 240; // 1 = full, 0 = empty

  // window
  background(245, 230, 205);
  noStroke();
  fill(150, 155, 165); // gray sky
  rect(60, 25, 480, 170, 8);
  fill(255, 200, 150, 255 * skyLevel); // warm sky on top
  rect(60, 25, 480, 170, 8);
  stroke(170, 120, 80);
  strokeWeight(6);
  noFill();
  rect(60, 25, 480, 170, 8);
  line(300, 25, 300, 195); // window frame
  strokeWeight(1);

  noStroke();
  fill(170, 120, 80);
  rect(0, 260, width, 140); // table

  if (gotCroissant) {
    drawCroissant(width / 2 + 90, 250);
  }

  // cup lifts when drinking
  push();
  translate(width / 2, 220);
  if (drinking && sipFrames < 60) {
    translate(0, -15);
    rotate(-0.25);
  }
  noStroke();
  fill(today.drinkColor);
  rect(-28, 38 - 74 * drinkLeft, 56, 74 * drinkLeft, 0, 0, 10, 10);
  drawEmptyGlass(0, 0);
  pop();

  // thoughts
  let thoughts = [
    "Window seat.",
    "Bitter first.",
    "Then sweet.",
    "Like any other day.",
    today.healed
  ];
  noStroke();
  fill(255);
  textSize(16);
  if (drinking == false) {
    // last line when empty
    let t = min(sipCount, 3);
    if (drunkFrames >= 240) {
      t = 4;
    }
    text(thoughts[t], width / 2, 305);
  }

  // instructions
  textSize(13);
  if (drunkFrames == 0) {
    text("Hold UP to sip. Let go to look outside.", width / 2, 350);
  } else if (drinking && sipFrames >= 60) {
    text("Let go. Look outside.", width / 2, 350);
  } else if (drunkFrames >= 240 && skyLevel > 0.9) {
    text("Press UP to head back", width / 2, 350);
  }
}

// walk back
function walkBackScene() {
  drawStreet(150); // lighter

  // cafe at the top
  drawSky();
  drawCafeFront();

  // goal: D12
  noStroke();
  fill(matcha);
  rect(0, height - 55, width, 55);
  fill(darkMatcha);
  textSize(16);
  text("↓  back to D12  ↓", width / 2, height - 28);

  // faded, don't block
  for (let i = 0; i < obstacleNum; i++) {
    obstacles[i].body(true);
    obstacles[i].move();
    if (obstacles[i].touching() && messageTimer == 0) {
      message = obstacles[i].name + "? It's fine.";
      messageTimer = 60;
    }
  }

  cup1.body();
  cup1.move(today.mySpeed + 2);   // lighter steps

  drawMessage(height - 75);

  // reached D12
  if (cup1.y + cup1.h / 2 > height - 55) {
    scene = 5;
  }
}

function endScene() {
  background(215, 235, 195);
  noStroke();
  fill(40, 80, 40);
  textSize(26);
  text("Today's cup: " + today.name + " matcha", width / 2, 35);

  drawDrink(width / 2, 150);
  let order = today.recipe;
  if (gotCroissant) {
    drawCroissant(width / 2 + 70, 180);
    order = order + " + a croissant";
  }

  noStroke();

  // order
  fill(90, 120, 90);
  textSize(13);
  text(order, width / 2, 208);

  // how i feel
  fill(40, 80, 40);
  textSize(18);
  textStyle(BOLD);
  text(today.healed, width / 2, 233);

  // rule
  fill(150, 78, 72);
  textSize(14);
  text("One cup a day. Never after 4.", width / 2, 259);
  textStyle(NORMAL);

  // last line
  fill(90, 120, 90);
  textStyle(ITALIC);
  text("And so it goes.", width / 2, 280);
  textStyle(NORMAL);
}

function lateScene() {
  background(225, 225, 225);
  noStroke();
  fill(60);
  textSize(28);
  text("4:00 PM.", width / 2, 35);

  drawEmptyGlass(width / 2, 150);

  fill(60);
  noStroke();
  textSize(15);
  text("No caffeine after 4. No matcha today.", width / 2, 225);
  text("Tomorrow, then.", width / 2, 250);
}

// HELPERS

// show / hide button
function placeButton() {
  if (startButton == undefined) {
    return;
  }

  // keep it on the canvas
  startButton.position(cnv.position().x + 200, cnv.position().y + 300);

  if (scene == 1) {
    startButton.html("CLICK TO START");
    startButton.show();
  } else if (scene == 5 || scene == 6) {
    startButton.html("ANOTHER DAY");
    startButton.show();
  } else {
    startButton.hide();
  }
}

// messages
function drawMessage(y) {
  if (messageTimer > 0) {
    push();
    textFont("Courier New");
    textStyle(BOLD);
    textSize(16);

    // box behind text
    noStroke();
    fill(255, 235);
    rectMode(CENTER);
    rect(width / 2, y, 420, 28, 14);

    fill(55, 85, 40);
    text(message, width / 2, y);
    pop();
    messageTimer = messageTimer - 1;
  }
}

// minutes -> 3:05 PM
function clockText() {
  let h = floor(clock / 60) - 12; // 15 -> 3
  let m = floor(clock % 60);
  if (m < 10) {
    return h + ":0" + m + " PM";
  }
  return h + ":" + m + " PM";
}

// one whisk, too fast doesn't count
function whiskStroke(side) {
  if (lastWhisk == side) {
    return;   // left right left right
  }

  let gap = millis() - lastWhiskTime;
  lastWhiskTime = millis();
  lastWhisk = side;

  if (gap < 250) {
    message = "Too fast. Slow down.";
    messageTimer = 60;
  } else if (gap > 1000) {
    whisk = whisk + 2;
    message = "Keep the rhythm.";
    messageTimer = 40;
    pushFog(12);  // a little
  } else {
    whisk = whisk + 5;
    pushFog(30);  // more
  }

  whisk = min(whisk, 100);
}

// push all fog
function pushFog(amount) {
  for (let i = 0; i < fog.length; i++) {
    fog[i].pushAway(amount);
  }
}

function startWalkBack() {
  scene = 7;
  cup1.x = width / 2;
  cup1.y = 80;
  cup1.col = matcha;   // matcha color

  // slower
  for (let i = 0; i < obstacleNum; i++) {
    obstacles[i].s = obstacles[i].s * 0.4;
  }

  message = "No rush. Head back down to D12.";
  messageTimer = 150;
}

// DRAWING HELPERS

// street
function drawStreet(asphalt) {
  background(asphalt);
  stroke(240);
  strokeWeight(3);
  for (let i = 1; i < laneY.length; i++) {
    let lineY = laneY[i] - 10;
    for (let x = 0; x < width; x += 40) {
      line(x, lineY, x + 20, lineY); // dashed lines
    }
  }
  strokeWeight(1);
}

// drink
function drawDrink(x, y) {
  noStroke();
  fill(240, 232, 210);
  rect(x - 28, y - 36, 56, 74, 0, 0, 10, 10); // soy milk

  fill(today.drinkColor);
  if (today.name == "Choji") {
    rect(x - 28, y - 36, 56, 42); // double matcha
  } else {
    rect(x - 28, y - 36, 56, 26); // matcha
  }

  if (today.name == "Sorate") {
    stroke(180); // steam
    strokeWeight(2);
    noFill();
    for (let k = -1; k <= 1; k++) {
      let sx = x + k * 14;
      line(sx, y - 48, sx - 4, y - 56); // zigzag steam
      line(sx - 4, y - 56, sx + 4, y - 65);
      line(sx + 4, y - 65, sx, y - 74);
    }
    noStroke();
  }

  if (today.name == "Rok") {
    fill(255); // cream on top
    ellipse(x - 13, y - 40, 30, 16);
    ellipse(x + 13, y - 40, 30, 16);
    ellipse(x, y - 49, 24, 16);
  }

  drawEmptyGlass(x, y);
}

function drawEmptyGlass(x, y) {
  stroke(80);
  strokeWeight(3);
  noFill();
  rect(x - 30, y - 40, 60, 80, 0, 0, 12, 12); // glass

  // straw (not for hot)
  if (today.name != "Sorate") {
    stroke(60, 130, 70);
    strokeWeight(5);
    line(x + 12, y - 62, x, y + 10);
  }

  stroke(0);
  strokeWeight(1);
}

// M T W T F
function drawWeekStrip(cx, cy) {
  let letters = ["M", "T", "W", "T", "F"];
  let size = 20;
  let gap = 4;
  let left = cx - (5 * size + 4 * gap) / 2;
  textSize(11);
  for (let i = 0; i < 5; i++) {
    let x = left + i * (size + gap);
    stroke(80);
    if (i == todayIndex) {
      fill(40, 80, 40);
    } else {
      fill(255);
    }
    rect(x, cy - size / 2, size, size, 4);
    noStroke();
    if (i == todayIndex) {
      fill(255);
    } else {
      fill(80);
    }
    text(letters[i], x + size / 2, cy);
  }
  stroke(0);
}

// sky
function drawSky() {
  noStroke();
  if (today.weather == "sun") {
    fill(195, 225, 245);
    rect(0, 0, width, 55);
    fill(255, 215, 80);
    ellipse(540, 27, 34, 34); // sun
  } else if (today.weather == "cloud") {
    fill(185, 190, 198);
    rect(0, 0, width, 55);
    cloudX = cloudX + 0.3;
    if (cloudX > width) {
      cloudX = 0;
    }
    fill(235);
    for (let k = 0; k < 3; k++) {
      let x = (cloudX + k * 200) % width;
      ellipse(x, 24, 50, 22);
      ellipse(x + 20, 17, 36, 22);
    }
  } else {
    fill(120, 125, 135); // rainy gray
    rect(0, 0, width, 55);
  }
}

// cafe fronts
function drawCafeFront() {
  let left = 200;
  let w = 200;
  stroke(80);
  strokeWeight(1);

  if (today.name == "Sorate") {
    fill(185, 145, 100); // wood front
    rect(left, 0, w, 55);
    fill(60, 50, 40);
    rect(width / 2 - 21, 18, 42, 37); // door
    fill(250); // white noren curtain
    for (let k = 0; k < 3; k++) {
      rect(width / 2 - 21 + k * 14, 18, 14, 17);
    }
  } else if (today.name == "Choji") {
    fill(240, 238, 230); // white front
    rect(left, 0, w, 55);
    for (let k = 0; k < 10; k++) { // striped awning
      if (k % 2 == 0) {
        fill(90, 140, 70);
      } else {
        fill(255);
      }
      rect(left + k * 20, 0, 20, 13);
    }
    fill(60, 50, 40);
    rect(width / 2 - 20, 20, 40, 35); // door
  } else {
    fill(245, 215, 215); // pink front
    rect(left, 0, w, 55);
    fill(60, 50, 40);
    rect(width / 2 - 20, 20, 40, 35); // door
    fill(255);
    ellipse(left + 45, 28, 36, 36); // round sign
  }

  // cafe name
  noStroke();
  fill(50);
  textSize(13);
  if (today.name == "Rok") {
    text(today.name, left + 45, 28);
  } else {
    text(today.name, left + 45, 34);
  }
  stroke(0);
}

// mission card
function drawMissionCard() {
  push();
  rectMode(CENTER);
  stroke(150, 95, 40);
  strokeWeight(2);
  fill(255, 240, 205);
  rect(width / 2, 279, 440, 34, 10);
  drawCroissant(width / 2 - 190, 279);
  noStroke();
  fill(120, 70, 20);
  textFont("Courier New");
  textStyle(BOLD);
  textSize(14);
  text("MISSION: croissant from " + bakeryName, width / 2 + 15, 279);
  pop();
}

// checklist
function drawMissionTag(x, y) {
  push();
  rectMode(CENTER);
  noStroke();
  fill(255, 240, 205);
  rect(x, y, 160, 30, 8);

  // checkbox
  stroke(120, 70, 20);
  strokeWeight(2);
  fill(255);
  rect(x - 60, y, 14, 14, 3);
  if (gotCroissant) {
    line(x - 65, y, x - 61, y + 5); // check mark
    line(x - 61, y + 5, x - 54, y - 5);
  }

  noStroke();
  fill(120, 70, 20);
  textFont("Courier New");
  textStyle(BOLD);
  textSize(13);
  textAlign(LEFT, CENTER);
  if (gotCroissant) {
    text("got croissant", x - 46, y);
  } else {
    text("get croissant", x - 46, y);
  }
  pop();
}

// croissant
function drawCroissant(x, y) {
  stroke(150, 95, 40);
  strokeWeight(1);
  fill(225, 160, 70);
  ellipse(x - 13, y + 4, 14, 11);
  ellipse(x + 13, y + 4, 14, 11);
  ellipse(x - 6, y, 16, 15);
  ellipse(x + 6, y, 16, 15);
  ellipse(x, y - 2, 16, 17);
  stroke(0);
}

// INPUT

function clickButton() {
  if (scene == 1) {
    scene = 2;
  } else if (scene == 5 || scene == 6) {
    resetGame();
    scene = 1;
  }
}

function keyPressed() {
  if (scene == 3) {
    // whisk
    if (keyIsDown(LEFT_ARROW)) {
      whiskStroke("left");
    }
    if (keyIsDown(RIGHT_ARROW)) {
      whiskStroke("right");
    }
  } else if (scene == 4) {
    // head back
    if (keyIsDown(UP_ARROW) && drunkFrames >= 240 && skyLevel > 0.9) {
      startWalkBack();
    }
  }
}

// RESET

function resetGame() {
  // random day
  let d = floor(random(dayNames.length));
  todayName = dayNames[d];
  todayIndex = d;
  today = cafes[dayCafe[d]];

  clock = 15 * 60; // 3pm
  message = "";
  messageTimer = 0;
  whisk = 0;
  lastWhisk = "";
  lastWhiskTime = 0;
  whiskAngle = 0;
  clearFrames = 0;
  sipFrames = 0;
  drunkFrames = 0;
  sipCount = 0;
  skyLevel = 0;

  // new fog
  fog = [];
  for (let i = 0; i < 14; i++) {
    fog.push(new FogPuff());
  }
  gotCroissant = false;

  // obstacles
  obstacles = [];
  for (let i = 0; i < obstacleNum; i++) {
    let name = today.things[i % today.things.length];
    let lane = i % laneY.length;
    let speed = random(today.minSpeed, today.maxSpeed);
    if (lane % 2 == 1) {
      speed = -speed; // go left
    }
    obstacles.push(new Obstacle(i * 75, laneY[lane], speed, name));
  }

  cup1 = new Cup();
}

// CLASSES

class Cafe {
  constructor(name, address, walk) {
    this.name = name;
    this.address = address;
    this.walk = walk;
    this.mood = "";
    this.recipe = "";
    this.flavor = "";
    this.healed = "";
    this.things = [];
    this.mySpeed = 3;
    this.minSpeed = 1;
    this.maxSpeed = 3;
    this.clockSpeed = 0.04;
    this.dim = 0;
    this.weather = "sun";
    this.drinkColor = color(120, 170, 80);
  }
}

class FogPuff {
  constructor() {
    this.x = random(width);
    this.y = random(20, 320);
    this.size = random(120, 220);
    this.drift = random(-0.15, 0.15); // float
    this.pushLeft = 0; // push distance left
  }

  move() {
    this.x = this.x + this.drift;

    // move away from cup
    if (this.pushLeft > 0) {
      if (this.x < width / 2) {
        this.x = this.x - 2;
      } else {
        this.x = this.x + 2;
      }
      if (this.y < 210) {
        this.y = this.y - 1;
      } else {
        this.y = this.y + 1;
      }
      this.pushLeft = this.pushLeft - 2;
    }
  }

  pushAway(amount) {
    this.pushLeft = this.pushLeft + amount;
  }

  // 1 thick, 0 gone
  body(strength) {
    noStroke();
    fill(255, 150 * strength);
    ellipse(this.x, this.y, this.size, this.size * 0.6);
  }
}

class Cup {
  constructor() {
    this.x = width / 2;
    this.y = height - 40;
    this.w = 30;
    this.h = 30;
    this.col = color(255, 255, 255, 150); // empty
  }

  body() {
    push();
    translate(this.x, this.y);

    // sway on walk back
    if (scene == 7) {
      swayAngle = swayAngle + 0.01 * swayDir;
      if (swayAngle > 0.15) {
        swayDir = -1;
      }
      if (swayAngle < -0.15) {
        swayDir = 1;
      }
      rotate(swayAngle);
    }

    let left = -this.w / 2;
    let top = -this.h / 2;

    // glass
    stroke(80);
    strokeWeight(2);
    fill(this.col);
    rect(left, top, this.w, this.h, 0, 0, 5, 5);

    // straw
    stroke(60, 130, 70);
    strokeWeight(3);
    line(6, top - 10, 2, top + 15);

    // umbrella
    if (today.weather == "rain" && scene == 2) {
      stroke(60);
      strokeWeight(2);
      line(-8, top - 18, -8, top + 6); // handle
      line(-8, top + 6, -3, top + 8);  // little hook
      fill(40, 60, 110);
      strokeWeight(1);
      triangle(-34, top - 14, 18, top - 14, -8, top - 32); // canopy
    }

    pop();
  }

  move(speed) {
    if (keyIsDown(UP_ARROW)) {
      this.y -= speed;
    }
    if (keyIsDown(DOWN_ARROW)) {
      this.y += speed;
    }
    if (keyIsDown(LEFT_ARROW)) {
      this.x -= speed;
    }
    if (keyIsDown(RIGHT_ARROW)) {
      this.x += speed;
    }
    // stay on screen
    this.x = constrain(this.x, this.w / 2, width - this.w / 2);
    this.y = constrain(this.y, this.h / 2, height - this.h / 2);
  }

  reset() {
    this.x = width / 2;
    this.y = height - 40;
  }
}

class Obstacle {
  constructor(x, y, s, name) {
    this.x = x;
    this.y = y;
    this.s = s;
    this.name = name;
    this.w = 40;
    this.h = 30;
  }

  // faded on walk back
  body(faded) {
    push();

    let cx = this.x + this.w / 2; // center x
    let cy = this.y + this.h / 2; // center y
    let y = this.y;
    stroke(60);
    strokeWeight(1);

    switch (this.name) {
      case "alarm":
        fill(230, 80, 80);
        ellipse(cx - 9, y + 4, 9, 9); // bells
        ellipse(cx + 9, y + 4, 9, 9);
        ellipse(cx, cy + 2, 26, 26);  // clock
        fill(255);
        ellipse(cx, cy + 2, 19, 19);
        line(cx, cy + 2, cx, cy - 5);  // hands
        line(cx, cy + 2, cx + 5, cy + 2);
        break;
      case "email":
        fill(255);
        rect(cx - 15, y + 5, 30, 20);
        line(cx - 15, y + 5, cx, y + 16);
        line(cx + 15, y + 5, cx, y + 16);
        break;
      case "coffee":
        noFill();
        ellipse(cx + 13, cy + 3, 10, 10); // handle
        fill(255);
        rect(cx - 12, y + 6, 24, 22, 0, 0, 6, 6); // cup
        fill(110, 65, 35);
        rect(cx - 10, y + 8, 20, 5); // coffee
        break;
      case "bike":
        noFill();
        strokeWeight(2);
        ellipse(cx - 11, cy + 5, 16, 16); // wheels
        ellipse(cx + 11, cy + 5, 16, 16);
        line(cx - 11, cy + 5, cx, cy - 4); // frame
        line(cx, cy - 4, cx + 11, cy + 5);
        line(cx - 4, cy - 8, cx + 4, cy - 8); // seat
        strokeWeight(1);
        break;
      case "taxi":
        fill(250, 200, 30);
        rect(cx - 19, cy - 2, 38, 13, 3); // body
        rect(cx - 10, cy - 10, 20, 9, 3); // roof
        fill(40);
        ellipse(cx - 10, cy + 12, 9, 9);  // wheels
        ellipse(cx + 10, cy + 12, 9, 9);
        break;
      case "crit":
        line(cx - 10, y + 29, cx, y + 2);  // easel legs
        line(cx + 10, y + 29, cx, y + 2);
        fill(255);
        rect(cx - 12, y + 4, 24, 17);       // my work
        stroke(200, 40, 40);
        line(cx - 7, y + 8, cx + 7, y + 17); // red marks
        line(cx + 7, y + 8, cx - 7, y + 17);
        break;
      case "deadline":
        fill(255);
        rect(cx - 13, y + 4, 26, 25, 3);
        fill(220, 60, 60);
        rect(cx - 13, y + 4, 26, 8, 3, 3, 0, 0); // calendar top
        fill(220, 60, 60);
        noStroke();
        textSize(13);
        text("!", cx, cy + 6);
        break;
      case "crowd": {
        // { } needed for a loop in switch
        fill(120, 140, 200);
        for (let k = 0; k < 3; k++) {
          let px = cx - 12 + k * 12;
          ellipse(px, y + 8, 9, 9);        // head
          rect(px - 5, y + 13, 10, 15, 3); // body
        }
        break;
      }
    }

    // label
    noStroke();
    fill(255);
    textSize(9);
    text(this.name, cx, this.y + this.h + 7);

    // fade it
    if (faded) {
      noStroke();
      fill(150, 170);
      rect(this.x - 4, this.y - 4, this.w + 8, this.h + 18);
    }
    pop();
  }

  move() {
    this.x = this.x + this.s;
    if (this.x > width) {
      this.x = -this.w; // wrap
    }
    if (this.x < -this.w) {
      this.x = width;   // wrap
    }
  }

  touching() {
    return cup1.x + cup1.w / 2 > this.x &&
           cup1.x - cup1.w / 2 < this.x + this.w &&
           cup1.y + cup1.h / 2 > this.y &&
           cup1.y - cup1.h / 2 < this.y + this.h;
  }

  checkCollision() {
    if (this.touching()) {
      cup1.reset(); // back to D12
    // lose the croissant too, have to pick it up again
    if (today.name == "Rok" && gotCroissant) {
      gotCroissant = false;
      message = "Blocked by " + this.name + ". Dropped the croissant.";
    } else {
      message = "Blocked by " + this.name + ". Back to D12.";
    }
      messageTimer = 60;
    }
  }
}