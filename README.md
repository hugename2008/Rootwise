# ROOTWISE

A responsive smart crop monitoring and irrigation assistance dashboard built with React and Vite.

## Dashboard preview

The current interface uses clearly labelled sample readings so the layout can be explored before connecting the physical prototype.

## Project hardware

- Arduino Uno compatible board
- Capacitive soil-moisture sensor
- DHT11 temperature and humidity sensor
- HW-308 rain sensor
- I2C 16×2 LCD
- HC-05 Bluetooth module
- 1-channel relay module and mini DC water pump

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Hardware integration note

The dashboard is currently a frontend demonstration. It does not send commands to the pump or receive live sensor readings. The prototype uses an HC-05 Bluetooth Classic module; a supported Android bridge or gateway is needed to relay its data to a web dashboard. Keep irrigation safety checks in the Arduino firmware. Do not treat sample readings or the demo controls as physical device status.

## Stack

- React + Vite
- Recharts
- Lucide React
- Responsive CSS
