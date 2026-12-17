/*
  Thamad tray logger: ESP32 + HX711 load cell + SHT31.
  Posts {device_id, ts, grams, rh, temp_c} to the Thamad API every 5 minutes.

  Libraries (Arduino Library Manager): HX711 by Bogdan Necula, Adafruit SHT31.
  The tray itself needs no electricity; this kit only measures it.
*/
#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <time.h>
#include "HX711.h"
#include "Adafruit_SHT31.h"

// ---- Edit these ----
const char* WIFI_SSID = "your-wifi";
const char* WIFI_PASS = "your-password";
const char* API_URL   = "https://thamad-api.<your-subdomain>.workers.dev/api/ingest";
const char* API_KEY   = "your-ingest-key";
const char* DEVICE_ID = "liwa-01";
float CAL_FACTOR      = 420.0;   // raw units per gram; set with a known weight (see README)
const uint32_t PERIOD_MS = 5UL * 60UL * 1000UL;

// ---- Pins ----
const int HX_DT = 16, HX_SCK = 4;   // HX711
// SHT31 on I2C: SDA 21, SCL 22

HX711 scale;
Adafruit_SHT31 sht = Adafruit_SHT31();

void connectWifi() {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  for (int i = 0; i < 40 && WiFi.status() != WL_CONNECTED; i++) delay(500);
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  if (!sht.begin(0x44)) Serial.println("SHT31 not found");
  scale.begin(HX_DT, HX_SCK);
  scale.set_scale(CAL_FACTOR);
  // Tare with the EMPTY tray frame only, so grams = gel + water.
  scale.tare(20);
  connectWifi();
  configTime(0, 0, "pool.ntp.org", "time.google.com");  // UTC
}

void loop() {
  connectWifi();
  time_t now = time(nullptr);
  if (now > 1700000000 && WiFi.status() == WL_CONNECTED) {
    float grams = scale.get_units(10);
    float rh = sht.readHumidity();
    float t = sht.readTemperature();
    String body = String("{\"device_id\":\"") + DEVICE_ID + "\",\"ts\":" + String((unsigned long)now) +
                  ",\"grams\":" + String(grams, 1) +
                  (isnan(rh) ? String("") : ",\"rh\":" + String(rh, 1)) +
                  (isnan(t) ? String("") : ",\"temp_c\":" + String(t, 1)) + "}";
    HTTPClient http;
    http.begin(API_URL);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-Thamad-Key", API_KEY);
    int code = http.POST(body);
    Serial.printf("POST %d %s\n", code, body.c_str());
    http.end();
  }
  delay(PERIOD_MS);
}
