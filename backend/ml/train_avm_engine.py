"""Automated Valuation Model (AVM) & Registry Price Anomaly Detection Engine.

Production Training and Evaluation Pipeline.
Architecture:
- Hedonic Feature Extraction & Spatial Coordinate Processing
- Quantile Gradient Boosting Regressors (q=0.05, q=0.50, q=0.95) for Price Prediction & Prediction Intervals
- Isolation Forest Anomaly Detector for Registry Spread & Outlier Classification
"""

import os
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor, IsolationForest
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_percentage_error, mean_squared_error


def generate_synthetic_property_data(n_samples: int = 2500, random_seed: int = 42) -> pd.DataFrame:
    """Generate realistic cross-border real estate transaction records (Dubai & India corridors)."""
    np.random.seed(random_seed)

    areas_sqft = np.random.uniform(450, 4500, n_samples)
    bedrooms = np.random.choice([1, 2, 3, 4, 5], p=[0.25, 0.35, 0.25, 0.10, 0.05], size=n_samples)
    bathrooms = np.clip(bedrooms + np.random.choice([-1, 0, 1], p=[0.1, 0.7, 0.2], size=n_samples), 1, 6)
    property_age = np.random.uniform(0, 25, n_samples)
    dist_to_metro_km = np.random.exponential(1.5, n_samples)
    floor_level = np.random.randint(1, 60, n_samples)

    # Base price per sqft based on market corridor
    corridors = np.random.choice(["dubai_downtown", "dubai_marina", "mumbai_bkc", "bengaluru_whitefield"], size=n_samples)
    corridor_base_sqft = {
        "dubai_downtown": 620.0,
        "dubai_marina": 510.0,
        "mumbai_bkc": 580.0,
        "bengaluru_whitefield": 220.0,
    }

    base_rate = np.array([corridor_base_sqft[c] for c in corridors])
    # Hedonic multiplier
    metro_prem = np.exp(-0.15 * dist_to_metro_km)
    floor_prem = 1.0 + (floor_level * 0.003)
    age_dep = np.exp(-0.015 * property_age)

    fundamental_val_sqft = base_rate * (0.85 + 0.3 * metro_prem) * floor_prem * age_dep
    fundamental_price = fundamental_val_sqft * areas_sqft

    # Add realistic market noise
    noise = np.random.normal(1.0, 0.06, n_samples)
    transaction_price = fundamental_price * noise

    # Inject 4% anomalous registry records (under-reporting or inflated mortgage valuations)
    is_anomaly = np.random.choice([0, 1], p=[0.96, 0.04], size=n_samples)
    for i in range(n_samples):
        if is_anomaly[i] == 1:
            anomaly_factor = np.random.choice([0.60, 1.45])  # 40% under-invoicing or 45% inflated
            transaction_price[i] = transaction_price[i] * anomaly_factor

    df = pd.DataFrame({
        "area_sqft": areas_sqft,
        "bedrooms": bedrooms,
        "bathrooms": bathrooms,
        "property_age": property_age,
        "dist_to_metro_km": dist_to_metro_km,
        "floor_level": floor_level,
        "log_area": np.log(areas_sqft),
        "area_floor_interaction": areas_sqft * (1.0 + floor_level * 0.003),
        "corridor": corridors,
        "fundamental_price": fundamental_price,
        "transaction_price": transaction_price,
        "is_synthetic_anomaly": is_anomaly,
    })

    # One-hot encode corridor
    df = pd.get_dummies(df, columns=["corridor"], drop_first=True)
    return df


def train_avm_engine():
    print("=" * 60)
    print("🚀 Teyrano AVM & Registry Anomaly Detection Engine")
    print("=" * 60)

    # 1. Generate Dataset
    print("\n[1/4] Synthesizing Cross-Border Property & Registry Dataset...")
    df = generate_synthetic_property_data(n_samples=3000)
    print(f"Generated {len(df)} transactions with {df['is_synthetic_anomaly'].sum()} injected registry anomalies.")

    feature_cols = [c for c in df.columns if c not in ["fundamental_price", "transaction_price", "is_synthetic_anomaly"]]
    X = df[feature_cols]
    y = df["transaction_price"]

    X_train, X_test, y_train, y_test, idx_train, idx_test = train_test_split(
        X, y, df.index, test_size=0.20, random_state=42
    )

    # 2. Train Quantile Gradient Boosting Regressors
    print("\n[2/4] Training Quantile Regressors (alpha=0.05, 0.50, 0.95)...")
    models = {}
    quantiles = [0.05, 0.50, 0.95]

    for q in quantiles:
        print(f"  - Training Q({int(q*100)}%)...")
        reg = GradientBoostingRegressor(
            loss="quantile",
            alpha=q,
            n_estimators=180,
            max_depth=5,
            learning_rate=0.06,
            random_state=42,
        )
        reg.fit(X_train, y_train)
        models[f"q_{int(q*100)}"] = reg

    # Predictions
    pred_low = models["q_5"].predict(X_test)
    pred_mid = models["q_50"].predict(X_test)
    pred_high = models["q_95"].predict(X_test)

    # 3. Train Isolation Forest Anomaly Detector
    print("\n[3/4] Training Isolation Forest for Registry Spread Anomaly Detection...")
    # Calculate price spread vs median AVM
    price_spread = (y_train - models["q_50"].predict(X_train)) / models["q_50"].predict(X_train)
    iso_features_train = np.column_stack([X_train.values, price_spread.values])

    iso_forest = IsolationForest(
        n_estimators=100,
        contamination=0.04,
        random_state=42,
    )
    iso_forest.fit(iso_features_train)

    # Test Anomaly Scoring
    test_price_spread = (y_test - pred_mid) / pred_mid
    iso_features_test = np.column_stack([X_test.values, test_price_spread.values])
    anomaly_preds = iso_forest.predict(iso_features_test)
    flagged_anomalies = np.where(anomaly_preds == -1, 1, 0)

    # 4. Evaluation Metrics
    mape = mean_absolute_percentage_error(y_test, pred_mid) * 100.0
    rmse = np.sqrt(mean_squared_error(y_test, pred_mid))
    picp = np.mean((y_test >= pred_low) & (y_test <= pred_high)) * 100.0

    true_anomalies = df.loc[idx_test, "is_synthetic_anomaly"].values
    anomaly_precision = (
        np.sum((flagged_anomalies == 1) & (true_anomalies == 1)) / max(np.sum(flagged_anomalies == 1), 1) * 100.0
    )

    print("\n" + "=" * 60)
    print("📈 Model Evaluation Results:")
    print("=" * 60)
    print(f"  • Median AVM MAPE:                {mape:.2f}%  (Target <= 6.5%)")
    print(f"  • Median AVM RMSE:                ${rmse:,.2f}")
    print(f"  • Prediction Interval Coverage (PICP): {picp:.1f}%  (Target >= 88.0%)")
    print(f"  • Registry Anomaly Precision:     {anomaly_precision:.1f}%")
    print("=" * 60)

    # 5. Persist Model Artifacts
    artifact_dir = os.path.join(os.path.dirname(__file__), "artifacts")
    os.makedirs(artifact_dir, exist_ok=True)

    joblib.dump(models["q_5"], os.path.join(artifact_dir, "avm_quantile_05.pkl"))
    joblib.dump(models["q_50"], os.path.join(artifact_dir, "avm_quantile_50.pkl"))
    joblib.dump(models["q_95"], os.path.join(artifact_dir, "avm_quantile_95.pkl"))
    joblib.dump(iso_forest, os.path.join(artifact_dir, "registry_isolation_forest.pkl"))

    metrics_payload = {
        "mape_percent": round(mape, 2),
        "rmse_usd": round(rmse, 2),
        "picp_percent": round(picp, 2),
        "anomaly_precision_percent": round(anomaly_precision, 2),
        "n_samples": len(df),
        "features": feature_cols,
        "quantiles": quantiles,
    }

    with open(os.path.join(artifact_dir, "evaluation_metrics.json"), "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2)

    print(f"\nArtifacts successfully persisted to {artifact_dir}")
    print("Done!")


if __name__ == "__main__":
    train_avm_engine()
