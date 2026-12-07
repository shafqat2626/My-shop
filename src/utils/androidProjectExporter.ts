// Generates clean Android Studio Kotlin + Jetpack Compose + Room + Hilt starter files
// for export from Settings -> Android Studio Blueprint.

export function buildAndroidStudioBlueprintFiles(): Record<string, string> {
  return {
    'app/build.gradle.kts': `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.dagger.hilt.android")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.smarttable.pro"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.smarttable.pro"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }
    buildFeatures { compose = true }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2025.02.00"))
    implementation("androidx.compose.material3:material3")
    implementation("androidx.navigation:navigation-compose:2.8.5")
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    implementation("androidx.room:room-paging:2.6.1")
    ksp("androidx.room:room-compiler:2.6.1")
    implementation("com.google.dagger:hilt-android:2.55")
    ksp("com.google.dagger:hilt-compiler:2.55")
    implementation("androidx.work:work-runtime-ktx:2.10.0")
    implementation("com.github.PhilJay:MPAndroidChart:v3.1.0")
    implementation("com.google.mlkit:barcode-scanning:17.3.0")
    implementation("org.apache.poi:poi-ooxml:5.3.0")
    implementation("com.tom-roush:pdfbox-android:2.0.27.0")
    implementation("com.android.billingclient:billing-ktx:7.1.1")
}`,
    'app/src/main/java/com/smarttable/pro/data/local/SmartTableDao.kt': `package com.smarttable.pro.data.local

import androidx.paging.PagingSource
import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "user_tables")
data class UserTableEntity(
    @PrimaryKey val id: String,
    val name: String,
    val folderId: String,
    val schemaJson: String,
    val updatedAt: Long
)

@Entity(tableName = "table_records", indices = [Index("tableId"), Index("updatedAt")])
data class TableRecordEntity(
    @PrimaryKey val id: String,
    val tableId: String,
    val cellsJson: String,
    val createdAt: Long,
    val updatedAt: Long
)

@Dao
interface SmartTableDao {
    @Query("SELECT * FROM user_tables ORDER BY updatedAt DESC")
    fun observeTables(): Flow<List<UserTableEntity>>

    @Query("SELECT * FROM table_records WHERE tableId = :tableId ORDER BY updatedAt DESC")
    fun pagingRecords(tableId: String): PagingSource<Int, TableRecordEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTable(table: UserTableEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertRecords(records: List<TableRecordEntity>)

    @Query("DELETE FROM user_tables WHERE id = :tableId")
    suspend fun deleteTable(tableId: String)
}`,
    'app/src/main/java/com/smarttable/pro/domain/formula/FormulaEngine.kt': `package com.smarttable.pro.domain.formula

import kotlin.math.roundToLong

object FormulaEngine {
    fun evaluate(expression: String, rowValues: Map<String, Any?>, allRows: List<Map<String, Any?>>): Any {
        val clean = expression.trim().removePrefix("=")
        if (clean.startsWith("IF(", ignoreCase = true)) {
            // Supports IF(condition, trueBranch, falseBranch)
            val inner = clean.substring(3, clean.lastIndexOf(')'))
            val parts = inner.split(",").map { it.trim() }
            if (parts.size == 3) {
                val condResult = evaluateCondition(parts[0], rowValues)
                return (if (condResult) parts[1] else parts[2]).trim('"')
            }
        }
        return evaluateArithmetic(clean, rowValues)
    }

    private fun evaluateCondition(cond: String, row: Map<String, Any?>): Boolean {
        val ops = listOf(">=", "<=", "!=", ">", "<", "=")
        val op = ops.firstOrNull { cond.contains(it) } ?: return false
        val (lhs, rhs) = cond.split(op, limit = 2).map { it.trim() }
        val lVal = evaluateArithmetic(lhs, row)
        val rVal = evaluateArithmetic(rhs, row)
        return when (op) {
            ">" -> lVal > rVal
            "<" -> lVal < rVal
            ">=" -> lVal >= rVal
            "<=" -> lVal <= rVal
            "=" -> lVal == rVal
            "!=" -> lVal != rVal
            else -> false
        }
    }

    private fun evaluateArithmetic(expr: String, row: Map<String, Any?>): Double {
        if (expr.contains("*")) {
            return expr.split("*").map { resolveNumber(it.trim(), row) }.reduce { a, b -> a * b }
        }
        if (expr.contains("+")) {
            return expr.split("+").sumOf { resolveNumber(it.trim(), row) }
        }
        return resolveNumber(expr, row)
    }

    private fun resolveNumber(token: String, row: Map<String, Any?>): Double =
        token.toDoubleOrNull() ?: row[token]?.toString()?.toDoubleOrNull() ?: 0.0
}`,
    'app/src/main/java/com/smarttable/pro/ui/MainActivity.kt': `package com.smarttable.pro.ui

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.*
import androidx.navigation.compose.rememberNavController
import dagger.hilt.android.AndroidEntryPoint

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                val navController = rememberNavController()
                Scaffold(
                    floatingActionButton = {
                        FloatingActionButton(onClick = { /* Add Record */ }) {
                            Text("+")
                        }
                    }
                ) { padding ->
                    Surface(modifier = androidx.compose.ui.Modifier.padding(padding)) {
                        Text("SmartTable Pro Android")
                    }
                }
            }
        }
    }
}`,
  };
}
