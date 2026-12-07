/*
  SIDE A — Arduino Uno prototype
  - HC-SR04 distance sensor: TRIG D6, ECHO D7
  - Photoresistor voltage divider: A0
  - RC522 RFID (3.3 V ONLY): RST D9, SS D10, MOSI D11, MISO D12, SCK D13
    Use logic-level shifting for Uno 5 V outputs going into 3.3 V RFID inputs.
  - WS2812B / NeoPixel LEDs: data D5, external regulated 5 V
  - Continuous-rotation servo: control D3, external regulated 5 V

  IMPORTANT: Connect ALL grounds together. Do not power a motor or a
  large LED strip from the Uno's 5 V pin. Standard 180-degree SG90s
  cannot spin a record continuously.

  Install libraries MFRC522 and Adafruit_NeoPixel in Arduino IDE.
  The Servo library ships with Arduino IDE.
*/

#include <SPI.h>
#include <MFRC522.h>
#include <Servo.h>
#include <Adafruit_NeoPixel.h>

const byte TRIG_PIN = 6;
const byte ECHO_PIN = 7;
const byte LIGHT_PIN = A0;
const byte LED_PIN = 5;
const byte SERVO_PIN = 3;
const byte RFID_SS = 10;
const byte RFID_RST = 9;
const byte LED_COUNT = 16;

// CHANGE THESE after reading real tag IDs in Serial Monitor or browser event log.
// Each UID must match the exact uppercase hex characters printed after "T,".
const char* RECORD_1_UID = "ENTER_UID_1";
const char* RECORD_2_UID = "ENTER_UID_2";
const char* RECORD_3_UID = "ENTER_UID_3";

MFRC522 reader(RFID_SS, RFID_RST);
Adafruit_NeoPixel leds(LED_COUNT, LED_PIN, NEO_GRB + NEO_KHZ800);
Servo platterMotor;

byte currentRecord = 0; // 0 until a recognized RFID record is scanned.
bool motorEnabled = false;
unsigned long lastSensorSend = 0;
char incoming[32];
byte incomingLength = 0;

void setup() {
  Serial.begin(9600);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  digitalWrite(TRIG_PIN, LOW);

  SPI.begin();
  reader.PCD_Init();

  leds.begin();
  leds.setBrightness(70);
  leds.clear();
  leds.show();

  platterMotor.attach(SERVO_PIN);
  platterMotor.write(90); // Neutral = stop on most continuous-rotation servos.
}

void loop() {
  checkRFID();
  receiveComputerCommands();

  if (millis() - lastSensorSend >= 80) {
    lastSensorSend = millis();
    const int distance = readDistanceCm();
    const int light = analogRead(LIGHT_PIN);

    // "S,record,distance,light" is the browser's expected message.
    Serial.print(F("S,"));
    Serial.print(currentRecord);
    Serial.print(',');
    Serial.print(distance);
    Serial.print(',');
    Serial.println(light);
  }

  // Continuous-rotation servo: values around 90 stop;
  // larger/smaller values change direction and approximate speed.
  platterMotor.write((motorEnabled && currentRecord != 0) ? 105 : 90);
}

int readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  const unsigned long echoMicroseconds = pulseIn(ECHO_PIN, HIGH, 24000UL);
  if (echoMicroseconds == 0) return 100;
  const int cm = (int)(echoMicroseconds * 0.0343 / 2.0);
  return constrain(cm, 5, 100);
}

void checkRFID() {
  if (!reader.PICC_IsNewCardPresent() || !reader.PICC_ReadCardSerial()) return;

  char uid[21]; // up to 10 UID bytes = 20 hex characters + terminator.
  byte index = 0;
  const char hex[] = "0123456789ABCDEF";
  for (byte i = 0; i < reader.uid.size && index < 20; i++) {
    const byte value = reader.uid.uidByte[i];
    uid[index++] = hex[value >> 4];
    uid[index++] = hex[value & 15];
  }
  uid[index] = '\0';

  if (strcmp(uid, RECORD_1_UID) == 0) currentRecord = 1;
  else if (strcmp(uid, RECORD_2_UID) == 0) currentRecord = 2;
  else if (strcmp(uid, RECORD_3_UID) == 0) currentRecord = 3;
  else {
    // Unknown tags are printed for easy setup; no new record is selected.
    Serial.print(F("T,"));
    Serial.println(uid);
  }

  reader.PICC_HaltA();
  reader.PCD_StopCrypto1();
}

void receiveComputerCommands() {
  // Small non-blocking newline-delimited command reader.
  while (Serial.available()) {
    const char ch = (char)Serial.read();
    if (ch == '\r') continue;
    if (ch == '\n') {
      incoming[incomingLength] = '\0';
      handleCommand(incoming);
      incomingLength = 0;
    } else if (incomingLength < sizeof(incoming) - 1) {
      incoming[incomingLength++] = ch;
    } else {
      incomingLength = 0;
    }
  }
}

void handleCommand(const char* command) {
  if (command[0] == 'M' && command[1] == ',') {
    motorEnabled = (command[2] == '1');
  }

  if (command[0] == 'L' && command[1] == ',') {
    int r = 0, g = 0, b = 0;
    if (sscanf(command + 2, "%d,%d,%d", &r, &g, &b) != 3) return;
    const uint32_t color = leds.Color(constrain(r, 0, 255),
                                      constrain(g, 0, 255),
                                      constrain(b, 0, 255));
    leds.fill(color);
    leds.show();
  }
}
