# ROOTWISE — Smart Crop Monitoring & Irrigation Assistance

ROOTWISE is a responsive dashboard for an Arduino-based crop monitoring prototype. It presents sensor readings from the physical prototype and keeps irrigation decisions on the Arduino firmware.

**Live dashboard:** https://hugename2008.github.io/Rootwise/

## What the project does

- Monitors soil moisture using a capacitive soil-moisture sensor.
- Reads ambient temperature and humidity using a DHT11.
- Detects rain using an HW-308 rain sensor.
- Displays the Arduino-reported plant and water-pump states when those fields are present in the serial output.
- Shows a live soil-moisture trend collected during the current browser session.
- Provides a responsive dashboard layout for laptop and mobile screens.

## Arduino firmware

The tested Arduino source is included at [`arduino/ROOTWISE_Arduino.ino`](arduino/ROOTWISE_Arduino.ino). It contains the pin assignments, sensor calibration values, LCD pages, automatic irrigation logic, relay and buzzer handling, USB serial reporting, and HC-05 command interface. The firmware is included as supplied; its tested control logic and calibration constants have not been changed in this repository update.

### Arduino libraries

Install these libraries through the Arduino IDE Library Manager before compiling:

- DHT sensor library (Adafruit)
- Adafruit Unified Sensor (dependency for the DHT library)
- LiquidCrystal I2C

`Wire.h` and `SoftwareSerial.h` are included with the Arduino AVR board package.

### Uploading

1. Open `arduino/ROOTWISE_Arduino.ino` in Arduino IDE.
2. Select the correct Arduino Uno-compatible board and its USB port.
3. Install the libraries listed above.
4. Compile and upload the sketch.
5. Open Serial Monitor at 9600 baud to inspect the sensor status output. Close Serial Monitor before connecting the website to the same USB port.

## Hardware

1. Arduino Uno-compatible board
2. Capacitive soil-moisture sensor
3. DHT11 temperature and humidity sensor
4. HW-308 rain sensor
5. I2C 16×2 LCD
6. HC-05 Bluetooth Classic module
7. 1-channel relay module
8. Mini DC water pump and tubing
9. LED, buzzer, resistors, jumper wires and breadboard/base materials

## Live connection

### Laptop — USB serial

The deployed dashboard uses the browser Web Serial API to read the Arduino's USB serial stream.

1. Connect the Arduino to the laptop with a USB data cable.
2. Close Arduino IDE Serial Monitor or any other application using the COM port.
3. Open the live dashboard in a current Chromium-based browser such as Brave, Chrome or Edge.
4. Select **Connect Arduino**, choose the Arduino's serial port and approve access.
5. The dashboard opens the port at **9600 baud**.

The page must be served from a secure context (the GitHub Pages HTTPS site qualifies). Web Serial is not supported in every browser.

### Serial message format

The dashboard recognises one field per line, with labels matching these examples:

```text
===== ROOTWISE =====
Soil: 42%
Temperature: 26.0
Humidity: 68
Rain: NO RAIN
Plant: CONDITION OK
Pump: OFF
====================
```

These labels match the current tested firmware's `printSerialStatus()` output. The Arduino sketch prints a status block approximately once per second at 9600 baud. The dashboard reads the soil, temperature, humidity, rain, plant and pump lines from that stream. The sketch also reports raw sensor values and mode over Bluetooth when the `STATUS` command is requested.

The timestamp prefix added by Arduino IDE's Serial Monitor is ignored. Soil values are expected to be percentages from 0 to 100, not raw analog readings. The plant and pump fields are displayed as reported by the Arduino; the dashboard does not infer or send their state.

If your sketch uses different labels, update the parser in `src/App.jsx` to match the exact serial output.


## Field insights and crop candidates

The **Field insights** page includes preliminary crop candidates when the Arduino has supplied soil-moisture, temperature, humidity and rain readings. The current rule-based prototype uses temperature and soil-moisture bands to display broad candidate groups (for example, pearl millet, sorghum, pulses, groundnut or other locally conditional options). Rain is used as immediate field context, not as a forecast; humidity is displayed as context and is not currently used to rank crops.

These suggestions are **not a validated agronomic recommendation engine** and do not establish that a crop is suitable for a particular plot. Sensor readings alone cannot determine crop suitability. Before planting, verify the local season, soil texture and depth, soil pH, drainage, water availability, variety, and local agricultural guidance. If a required live sensor reading is missing, the dashboard withholds the candidate list rather than inventing a reading.


## Phone support and Bluetooth limitation

The dashboard layout works on phones, but the current live sensor connection is **USB Web Serial for supported desktop browsers**. The HC-05 uses Bluetooth Classic SPP. A normal mobile browser cannot directly read that serial Bluetooth connection through Web Bluetooth.

To show live hardware data on a phone, the project needs an additional bridge, such as an Android companion app that forwards the HC-05 data over Wi-Fi, or a Wi-Fi-capable microcontroller/gateway. That bridge is not included in this repository, so phone access currently provides the dashboard interface rather than a direct live HC-05 connection.

## Irrigation safety

The dashboard is read-only for pump status. It does not send pump ON/OFF commands. Keep automatic/manual irrigation logic, rain protection, sensor-failure handling and pump safety checks in the tested Arduino firmware. Do not rely on a browser display as a safety interlock.

## Run locally

Requirements: Node.js 20 or later and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. USB serial access requires a supported browser and a secure context; localhost is treated as secure by modern browsers.

## Production build

```bash
npm run build
npm run preview
```

## Deployment

GitHub Actions builds the Vite app and deploys the `dist` directory to GitHub Pages whenever changes are pushed to `main`. The Vite base path is configured for the repository at `/Rootwise/`.

## Technology

- React 18
- Vite 6
- Recharts
- Lucide React
- Browser Web Serial API
- GitHub Pages and GitHub Actions
