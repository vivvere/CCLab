# SIDE A — Hybrid Turntable (IMA Lab Prototype)

An interactive jukebox/record player controlled by Arduino. **Sound is generated and played by the computer using `p5.sound`** — no Arduino speaker is required.

## What is included

- Three **original generated backing loops**: ambient (72 BPM), lo-fi (88 BPM), glitch (120 BPM)
- Live generative notes using `p5.PolySynth`; hand distance changes the melody
- Photoresistor mapped to a low-pass filter: dark = muffled, light = bright
- Optional microphone clap detector, plus a `Clap` button / spacebar for testing
- RFID disc identification, LED color control, continuous-rotation servo control
- Browser simulation mode, so the sound works before wiring any hardware

## Run the browser prototype

You need an internet connection **once per page load for the library scripts** in `index.html` (p5.js, p5.sound, WebSerial); the generated audio files themselves are bundled.

1. Extract this folder.
2. Open a terminal **inside this folder** and run `python3 -m http.server 8000`.
3. In Chrome or Edge, visit `http://localhost:8000`.
4. Click **Start sound**. Choose a record and move the distance/light sliders.
5. Click **Clap** (or press the spacebar) to add percussion. Optionally enable the microphone and clap.

Do not double-click `index.html` as a `file://` URL: audio assets and browser hardware permissions often require `localhost` or HTTPS.

## Arduino wiring (Uno)

| Part | Arduino Uno pins | Important note |
|---|---|---|
| HC-SR04 | TRIG D6, ECHO D7 | 5 V supply |
| Photoresistor | A0 via 10 kΩ voltage divider | Readings are 0–1023; reverse divider if needed |
| RC522 RFID | SS D10, RST D9, MOSI D11, MISO D12, SCK D13 | **Power at 3.3 V, not 5 V**; level-shift Uno 5 V output signals going to the reader |
| NeoPixel/WS2812B | Data D5 | Use proper external regulated 5 V supply |
| Continuous-rotation servo | Signal D3 | Use separate sufficient 5 V power source |

**Common ground:** Arduino ground, external motor supply ground, and LED supply ground must be connected. Choose an appropriate power supply, current limit, and data line protection for your strip. If using a conventional 180° SG90 servo, it will not continuously spin a record; swap it for a continuous-rotation servo or motor/stepper system.

## Upload the Arduino sketch

1. Install the **MFRC522** and **Adafruit NeoPixel** libraries in Arduino IDE. The Servo library is built into the Arduino IDE.
2. Open `arduino/HybridTurntable/HybridTurntable.ino`, select **Arduino Uno**, and upload.
3. Open Serial Monitor at **9600 baud** and scan all three RFID tags **before the discs are spinning**. Note the `T,UID` messages (for example, `T,A1B2C3D4`).
4. Replace `ENTER_UID_1`, `ENTER_UID_2`, `ENTER_UID_3` in the sketch with those real UIDs, upload again.
5. Close Serial Monitor before connecting the browser. Only one application can use the serial port at a time.
6. Click **Connect Arduino** in the browser, choose the Uno's USB serial port, and uncheck **Simulate sensors**.
7. Scan the three tagged discs to switch musical styles. The browser sends LED colors and motor-start/stop commands back to Arduino.

### Protocol

Arduino -> browser: `S,recordNumber,distanceCentimeters,lightRaw` (for example `S,2,24,610`). Unknown tags: `T,UID`.

Browser -> Arduino: `L,red,green,blue` (RGB LED color); `M,1` (motor enabled), `M,0` (motor off).

## Limitations of this first prototype

- **Disc removal is not detected.** RC522 scans a tag, then keeps the last selected record; it should not be treated as a continuous presence detector. Add a microswitch, Hall sensor, or other disc-presence mechanism if lifting a record must immediately stop the sound or motor.
- This prototype assumes a **continuous-rotation servo** with stop near `write(90)` and run near `write(105)`. Calibrate those values, and test without a disc first.
- The computer microphone hears room sound (possibly even the output). Use headphones or carefully position the mic to avoid accidental feedback or false clap triggers. Threshold is `0.09` in `readMic()`; tune it for your space.
- RFID recognition while the record is moving may be unreliable. Scan while stationary, then rotate.
- The browser's record buttons allow manual selection for testing. Physical RFID overrides the selected record when Arduino mode is active.
- Three WAV loops are original generated prototype assets, not licensed music; replace them with your own musical loops in the `assets/` folder if you wish.

## Where to edit the interactions

In `sketch.js`, edit the `RECORDS` object near the top to change keys, tempos, colors, and note patterns. `playGenerativeNote()` maps distance to actual musical notes. `filter.freq()` in `draw()` maps light readings to timbral brightness. `readMic()` detects claps. `updateArduinoLights()` sends lighting colors. `selectRecord()` swaps background loops.

To recreate the four WAV assets from code: `python3 tools/generate_loops.py` (requires NumPy).

If you have Playwright and a local Chromium installation, the optional `tests/smoke.js` checks basic browser behavior. It is not needed to run the project.

Library documentation: [p5.sound](https://p5js.org/reference/p5.sound/) · [p5.webserial](https://github.com/gohai/p5.webserial) · [RC522 library](https://github.com/miguelbalboa/rfid) · [Adafruit NeoPixel](https://github.com/adafruit/Adafruit_NeoPixel)
