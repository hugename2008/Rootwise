#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>
#include <SoftwareSerial.h>

// =====================================
// ROOTWISE 5.0
// SMART AGRICULTURE SYSTEM
// =====================================

// -------- PIN CONFIGURATION --------

#define DHTPIN 13
#define DHTTYPE DHT11

#define SOIL_PIN A0
#define RAIN_PIN A1

#define RELAY_PIN 6
#define LED_PIN 5
#define BUZZER_PIN 4

#define BT_RX 10
#define BT_TX 11

// -------- COMPONENTS --------

DHT dht(DHTPIN, DHTTYPE);

LiquidCrystal_I2C lcd(0x27, 16, 2);

SoftwareSerial bluetooth(BT_RX, BT_TX);

// =====================================
// CALIBRATION SETTINGS
// =====================================

// Capacitive soil sensor
int SOIL_DRY_RAW = 800;
int SOIL_WET_RAW = 350;

// HW-308 rain sensor
int RAIN_THRESHOLD = 335;

// Your earlier readings:
// Dry/air approximately 320
// Wet approximately 350

const bool RAIN_WET_WHEN_ABOVE = true;

// Irrigation thresholds
const int DRY_LIMIT = 35;
const int WET_LIMIT = 55;

// Temperature protection
const float LOW_TEMP_LIMIT = 20.0;

// Relay configuration
const bool RELAY_ACTIVE_LOW = true;

// =====================================
// SYSTEM VARIABLES
// =====================================

int soilRaw = 0;
int rainRaw = 0;
int soilPercent = 0;

float temperature = 0;
float humidity = 0;

bool rainDetected = false;
bool dhtValid = false;

bool automaticMode = true;
bool pumpState = false;

bool soilNeedsWater = false;

unsigned long lastSensorRead = 0;
unsigned long lastDHTRead = 0;
unsigned long lastLCDChange = 0;

const unsigned long SENSOR_INTERVAL = 1000;
const unsigned long DHT_INTERVAL = 2000;
const unsigned long LCD_INTERVAL = 2500;

int lcdPage = 0;

// =====================================
// PLANT STATUS
// =====================================

String getPlantStatus() {

  if (soilPercent < DRY_LIMIT) {
    return "NEED WATER";
  }

  if (soilPercent >= WET_LIMIT) {
    return "SOIL MOIST";
  }

  return "CONDITION OK";
}

// =====================================
// PUMP CONTROL
// =====================================

void setPump(bool state) {

  // Rain protection
  if (state && rainDetected) {
    state = false;
  }

  // Low temperature protection
  if (state && (!dhtValid ||
                temperature < LOW_TEMP_LIMIT)) {
    state = false;
  }

  pumpState = state;

  if (RELAY_ACTIVE_LOW) {
    digitalWrite(RELAY_PIN,
                 pumpState ? LOW : HIGH);
  } else {
    digitalWrite(RELAY_PIN,
                 pumpState ? HIGH : LOW);
  }

  // LED indicates pump operation
  digitalWrite(LED_PIN,
               pumpState ? HIGH : LOW);
}

// =====================================
// SENSOR READING
// =====================================

void readSoilAndRain() {

  soilRaw = analogRead(SOIL_PIN);
  rainRaw = analogRead(RAIN_PIN);

  // Convert soil raw reading to percentage
  soilPercent = map(
    soilRaw,
    SOIL_DRY_RAW,
    SOIL_WET_RAW,
    0,
    100
  );

  soilPercent = constrain(
    soilPercent, 0, 100
  );

  // Rain detection
  if (RAIN_WET_WHEN_ABOVE) {
    rainDetected =
      rainRaw >= RAIN_THRESHOLD;
  } else {
    rainDetected =
      rainRaw <= RAIN_THRESHOLD;
  }

  soilNeedsWater =
    soilPercent < DRY_LIMIT;
}

void readDHT() {

  float t = dht.readTemperature();
  float h = dht.readHumidity();

  if (!isnan(t) && !isnan(h)) {

    temperature = t;
    humidity = h;

    dhtValid = true;

  } else {

    dhtValid = false;
  }
}

// =====================================
// AUTOMATIC IRRIGATION
// =====================================

void automaticControl() {

  // Priority 1: Rain detected
  if (rainDetected) {
    setPump(false);
    return;
  }

  // Priority 2: DHT failure
  if (!dhtValid) {
    setPump(false);
    return;
  }

  // Priority 3: Temperature too low
  if (temperature < LOW_TEMP_LIMIT) {
    setPump(false);
    return;
  }

  // Priority 4: Soil moisture control
  if (soilPercent < DRY_LIMIT) {
    setPump(true);
  }

  else if (soilPercent >= WET_LIMIT) {
    setPump(false);
  }
}

// =====================================
// BUZZER ALERTS
// =====================================

void alertControl() {

  // Alert for rain or low temperature
  if (rainDetected ||
      (dhtValid &&
       temperature < LOW_TEMP_LIMIT)) {

    digitalWrite(BUZZER_PIN, HIGH);

  } else {

    digitalWrite(BUZZER_PIN, LOW);
  }
}

// =====================================
// LCD DISPLAY
// =====================================

void printLCD(String line1, String line2) {

  lcd.setCursor(0, 0);
  lcd.print("                ");

  lcd.setCursor(0, 0);
  lcd.print(line1.substring(0, 16));

  lcd.setCursor(0, 1);
  lcd.print("                ");

  lcd.setCursor(0, 1);
  lcd.print(line2.substring(0, 16));
}

void displayLCD() {

  switch (lcdPage) {

    // SCREEN 1: SOIL
    case 0:

      printLCD(
        "SOIL: " +
        String(soilPercent) + "%",
        automaticMode ? "MODE: AUTOMATIC"
                      : "MODE: MANUAL"
      );

      break;

    // SCREEN 2: DHT11
    case 1:

      if (dhtValid) {

        printLCD(
          "TEMP: " +
          String(temperature, 1) + " C",
          "HUMID: " +
          String(humidity, 0) + "%"
        );

      } else {

        printLCD(
          "DHT11 ERROR",
          "CHECK SENSOR"
        );
      }

      break;

    // SCREEN 3: RAIN
    case 2:

      printLCD(
        rainDetected ?
        "RAIN: DETECTED" :
        "RAIN: NO RAIN",

        rainDetected ?
        "PUMP: BLOCKED" :
        "PUMP: ALLOWED"
      );

      break;

    // SCREEN 4: PLANT
    case 3:

      printLCD(
        "PLANT: STATUS",
        getPlantStatus()
      );

      break;

    // SCREEN 5: PUMP
    case 4:

      printLCD(
        "PUMP STATUS:",
        pumpState ? "PUMP: ON" : "PUMP: OFF"
      );

      break;
  }
}

// =====================================
// BLUETOOTH CONTROL
// =====================================

void sendStatus() {

  bluetooth.println();
  bluetooth.println("=== ROOTWISE 5.0 ===");

  bluetooth.print("SOIL: ");
  bluetooth.print(soilPercent);
  bluetooth.println("%");

  bluetooth.print("SOIL RAW: ");
  bluetooth.println(soilRaw);

  bluetooth.print("TEMPERATURE: ");
  if (dhtValid) {
    bluetooth.print(temperature);
    bluetooth.println(" C");
  } else {
    bluetooth.println("SENSOR ERROR");
  }

  bluetooth.print("HUMIDITY: ");
  if (dhtValid) {
    bluetooth.print(humidity);
    bluetooth.println("%");
  } else {
    bluetooth.println("SENSOR ERROR");
  }

  bluetooth.print("RAIN: ");
  bluetooth.println(
    rainDetected ? "DETECTED" : "NOT DETECTED"
  );

  bluetooth.print("RAIN RAW: ");
  bluetooth.println(rainRaw);

  bluetooth.print("PLANT STATUS: ");
  bluetooth.println(getPlantStatus());

  bluetooth.print("PUMP: ");
  bluetooth.println(pumpState ? "ON" : "OFF");

  bluetooth.print("MODE: ");
  bluetooth.println(
    automaticMode ? "AUTOMATIC" : "MANUAL"
  );

  bluetooth.println("====================");
}

void bluetoothControl() {

  if (!bluetooth.available()) {
    return;
  }

  String command =
    bluetooth.readStringUntil('\n');

  command.trim();
  command.toUpperCase();

  // AUTOMATIC MODE
  if (command == "A") {

    automaticMode = true;

    bluetooth.println("AUTOMATIC MODE");

    automaticControl();
  }

  // MANUAL MODE
  else if (command == "M") {

    automaticMode = false;

    setPump(false);

    bluetooth.println("MANUAL MODE");
  }

  // PUMP ON
  else if (command == "ON") {

    if (!automaticMode) {

      if (rainDetected) {
        bluetooth.println(
          "ERROR: RAIN DETECTED"
        );
      }

      else if (!dhtValid) {
        bluetooth.println(
          "ERROR: DHT SENSOR"
        );
      }

      else if (temperature < LOW_TEMP_LIMIT) {
        bluetooth.println(
          "ERROR: LOW TEMPERATURE"
        );
      }

      else {
        setPump(true);
        bluetooth.println("PUMP ON");
      }

    } else {

      bluetooth.println(
        "SELECT MANUAL MODE FIRST"
      );
    }
  }

  // PUMP OFF
  else if (command == "OFF") {

    setPump(false);

    bluetooth.println("PUMP OFF");
  }

  // STATUS
  else if (command == "STATUS") {

    sendStatus();
  }

  else {

    bluetooth.println(
      "COMMANDS: A M ON OFF STATUS"
    );
  }
}

// =====================================
// SERIAL MONITOR
// =====================================

void printSerialStatus() {

  Serial.println();
  Serial.println("===== ROOTWISE =====");

  Serial.print("Soil: ");
  Serial.print(soilPercent);
  Serial.println("%");

  Serial.print("Temperature: ");
  Serial.println(temperature);

  Serial.print("Humidity: ");
  Serial.println(humidity);

  Serial.print("Rain: ");
  Serial.println(
    rainDetected ? "DETECTED" : "NO RAIN"
  );

  Serial.print("Plant: ");
  Serial.println(getPlantStatus());

  Serial.print("Pump: ");
  Serial.println(pumpState ? "ON" : "OFF");

  Serial.println("====================");
}

// =====================================
// SETUP
// =====================================

void setup() {

  Serial.begin(9600);
  bluetooth.begin(9600);

  bluetooth.setTimeout(100);

  dht.begin();

  lcd.init();
  lcd.backlight();

  pinMode(RELAY_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  pinMode(SOIL_PIN, INPUT);
  pinMode(RAIN_PIN, INPUT);

  // Start all outputs safely
  if (RELAY_ACTIVE_LOW) {
    digitalWrite(RELAY_PIN, HIGH);
  } else {
    digitalWrite(RELAY_PIN, LOW);
  }

  digitalWrite(LED_PIN, LOW);
  digitalWrite(BUZZER_PIN, LOW);

  pumpState = false;

  printLCD(
    "ROOTWISE 5.0",
    "SYSTEM STARTING"
  );

  delay(2000);

  // Initial sensor readings
  readSoilAndRain();
  readDHT();

  printLCD(
    "ROOTWISE READY",
    "SMART IRRIGATION"
  );

  bluetooth.println("ROOTWISE 5.0 READY");
  bluetooth.println("A = AUTO");
  bluetooth.println("M = MANUAL");
  bluetooth.println("ON / OFF = PUMP");
  bluetooth.println("STATUS = ALL DATA");
}

// =====================================
// MAIN LOOP
// =====================================

void loop() {

  // Bluetooth commands
  bluetoothControl();

  // Read soil and rain every second
  if (millis() - lastSensorRead >=
      SENSOR_INTERVAL) {

    lastSensorRead = millis();

    readSoilAndRain();

    // Enforce safety in both modes
    if (rainDetected) {
      setPump(false);
    }

    if (!automaticMode) {

      if (rainDetected ||
          !dhtValid ||
          temperature < LOW_TEMP_LIMIT) {

        setPump(false);
      }

    } else {

      automaticControl();
    }

    alertControl();

    printSerialStatus();
  }

  // Read DHT11 every 2 seconds
  if (millis() - lastDHTRead >=
      DHT_INTERVAL) {

    lastDHTRead = millis();

    readDHT();

    if (automaticMode) {
      automaticControl();
    } else if (!dhtValid || temperature < LOW_TEMP_LIMIT) {
      setPump(false);
    }

    alertControl();
  }

  // Rotate LCD screens
  if (millis() - lastLCDChange >=
      LCD_INTERVAL) {

    lastLCDChange = millis();

    lcdPage++;

    if (lcdPage > 4) {
      lcdPage = 0;
    }

    displayLCD();
  }
}
