# NutriAI Mobile Integration Guide

## Apple iOS (HealthKit)

### Setup in Xcode

1. Enable HealthKit capability in your target
2. Add to `Info.plist`:
```xml
<key>NSHealthShareUsageDescription</key>
<string>NutriAI reads your health data to provide personalized nutrition insights</string>
<key>NSHealthUpdateUsageDescription</key>
<string>NutriAI writes nutrition data to Apple Health</string>
```

### Swift Integration

```swift
import HealthKit
import Foundation

class NutriAIHealthKit {
    let healthStore = HKHealthStore()
    let apiBase = "https://api.nutriai.app/api/v1"
    var authToken: String = ""

    // Request permissions
    func requestPermissions() async throws {
        let readTypes: Set<HKObjectType> = [
            HKObjectType.quantityType(forIdentifier: .dietaryEnergyConsumed)!,
            HKObjectType.quantityType(forIdentifier: .bodyMass)!,
            HKObjectType.quantityType(forIdentifier: .heartRate)!,
            HKObjectType.categoryType(forIdentifier: .sleepAnalysis)!,
            HKObjectType.quantityType(forIdentifier: .stepCount)!,
        ]
        let writeTypes: Set<HKSampleType> = [
            HKObjectType.quantityType(forIdentifier: .dietaryEnergyConsumed)!,
            HKObjectType.quantityType(forIdentifier: .dietaryProtein)!,
            HKObjectType.quantityType(forIdentifier: .dietaryCarbohydrates)!,
            HKObjectType.quantityType(forIdentifier: .dietaryFatTotal)!,
        ]
        try await healthStore.requestAuthorization(toShare: writeTypes, read: readTypes)
    }

    // Sync daily health data to NutriAI
    func syncToNutriAI() async throws {
        let today = Calendar.current.startOfDay(for: Date())
        let tomorrow = Calendar.current.date(byAdding: .day, value: 1, to: today)!
        let predicate = HKQuery.predicateForSamples(withStart: today, end: tomorrow)

        // Collect data and POST to /api/v1/mobile/apple/sync
        var url = URL(string: "\(apiBase)/mobile/apple/sync")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.addValue("Bearer \(authToken)", forHTTPHeaderField: "Authorization")
        request.addValue("application/json", forHTTPHeaderField: "Content-Type")
        // ... fill in steps, sleep, etc.
    }

    // Write meal nutrition to HealthKit
    func writeMealToHealthKit(calories: Double, protein: Double, carbs: Double, fat: Double, date: Date) async throws {
        var samples: [HKQuantitySample] = []

        func makeSample(_ typeId: HKQuantityTypeIdentifier, _ value: Double, _ unit: HKUnit) -> HKQuantitySample {
            let type = HKQuantityType.quantityType(forIdentifier: typeId)!
            let quantity = HKQuantity(unit: unit, doubleValue: value)
            return HKQuantitySample(type: type, quantity: quantity, start: date, end: date)
        }

        samples.append(makeSample(.dietaryEnergyConsumed, calories, .kilocalorie()))
        samples.append(makeSample(.dietaryProtein, protein, .gram()))
        samples.append(makeSample(.dietaryCarbohydrates, carbs, .gram()))
        samples.append(makeSample(.dietaryFatTotal, fat, .gram()))

        try await healthStore.save(samples)
    }
}
```

---

## Android (Google Fit / Health Connect)

### Gradle Setup

```kotlin
// build.gradle (app)
dependencies {
    implementation("androidx.health.connect:connect-client:1.1.0-rc01")
}
```

### Kotlin Integration

```kotlin
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.records.NutritionRecord
import androidx.health.connect.client.records.metadata.Metadata
import java.time.Instant
import java.time.ZoneOffset

class NutriAIHealthConnect(private val context: Context) {
    private val healthConnectClient by lazy { HealthConnectClient.getOrCreate(context) }
    private val apiBase = "https://api.nutriai.app/api/v1"

    // Request Health Connect permissions
    val permissions = setOf(
        HealthPermission.getReadPermission(NutritionRecord::class),
        HealthPermission.getWritePermission(NutritionRecord::class),
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(SleepSessionRecord::class),
    )

    // Write meal to Health Connect
    suspend fun writeMeal(calories: Double, proteinG: Double, carbsG: Double, fatG: Double, mealName: String) {
        val nutritionRecord = NutritionRecord(
            startTime = Instant.now(),
            endTime = Instant.now().plusSeconds(1800),
            startZoneOffset = ZoneOffset.UTC,
            endZoneOffset = ZoneOffset.UTC,
            energy = Energy.kilocalories(calories),
            protein = Mass.grams(proteinG),
            totalCarbohydrate = Mass.grams(carbsG),
            totalFat = Mass.grams(fatG),
            mealType = MealType.MEAL_TYPE_LUNCH,
            name = mealName,
            metadata = Metadata.autoRecorded()
        )
        healthConnectClient.insertRecords(listOf(nutritionRecord))
    }

    // Sync to NutriAI API
    suspend fun syncToNutriAI(authToken: String) {
        val today = LocalDate.now()
        // Read steps, sleep, etc. then POST to /api/v1/mobile/google/sync
        val client = OkHttpClient()
        val body = JSONObject().apply {
            put("steps", readStepsToday())
            put("sleep_duration_ms", readSleepDuration())
            put("sync_timestamp", Instant.now().toString())
        }
        val request = Request.Builder()
            .url("$apiBase/mobile/google/sync")
            .addHeader("Authorization", "Bearer $authToken")
            .post(body.toString().toRequestBody("application/json".toMediaType()))
            .build()
        client.newCall(request).execute()
    }
}
```

---

## React Native (Cross-Platform)

```javascript
// npm install react-native-health @kingstinct/react-native-healthkit

import AppleHealthKit from 'react-native-health'
import { api } from './services/api'

export const syncWithHealthApps = async () => {
  const permissions = {
    permissions: {
      read: ['Steps', 'SleepAnalysis', 'HeartRate', 'ActiveEnergyBurned'],
      write: ['Calories', 'Protein', 'Carbohydrates', 'TotalFat'],
    },
  }

  AppleHealthKit.initHealthKit(permissions, async (error) => {
    if (error) return console.warn('HealthKit error:', error)

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    AppleHealthKit.getStepCount({ date: today.toISOString() }, async (err, results) => {
      if (!err) {
        await api.post('/mobile/apple/sync', {
          steps: results.value,
          sync_date: today.toISOString().split('T')[0],
        })
      }
    })
  })
}
```

---

## API Endpoints Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/mobile/apple/connect` | Connect HealthKit token |
| POST | `/api/v1/mobile/apple/sync` | Sync health data from iOS |
| GET  | `/api/v1/mobile/apple/export` | Export nutrition to HealthKit format |
| POST | `/api/v1/mobile/google/connect` | Connect Google Fit OAuth |
| POST | `/api/v1/mobile/google/sync` | Sync fitness data from Android |
| GET  | `/api/v1/mobile/google/export` | Export nutrition to Google Fit format |
| GET  | `/api/v1/mobile/status` | Check integration status |
