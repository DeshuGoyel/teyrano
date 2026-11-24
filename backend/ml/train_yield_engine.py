"""Cross-Border Property Rental Yield & Capital Appreciation Prediction Engine.

Production Training and Evaluation Pipeline.
Architecture:
- Hedonic Feature Extraction & Spatial Multiplier Processing
- Quantile Gradient Boosting Regressors (q=0.10, q=0.50, q=0.90) for Gross Rental Yield Estimation
- 3-Year Capital Appreciation CAGR Forecaster
- Net Cap Rate Computation factoring jurisdictional service charges
"""

import os
import json
import pickle
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_percentage_error, mean_squared_error


def generate_synthetic_yield_data(n_samples: int = 3000, random_seed: int = 42) -> pd.DataFrame:
    """Generate realistic cross-border rental and capital appreciation records."""
    np.random.seed(random_seed)

    areas_sqft = np.random.uniform(450, 4500, n_samples)
    bedrooms = np.random.choice([1, 2, 3, 4, 5], p=[0.25, 0.35, 0.25, 0.10, 0.05], size=n_samples)
    bathrooms = np.clip(bedrooms + np.random.choice([-1, 0, 1], p=[0.1, 0.7, 0.2], size=n_samples), 1, 6)
    property_age = np.random.uniform(0, 25, n_samples)
    dist_to_metro_km = np.random.exponential(1.5, n_samples)
    floor_level = np.random.randint(1, 60, n_samples)

    corridors = np.random.choice(
        ["dubai_downtown", "dubai_marina", "mumbai_bkc", "bengaluru_whitefield"],
        size=n_samples,
    )

    # Base gross rental yield % per corridor
    # Dubai corridors feature higher rental yields (~6.5-7.5%), Mumbai BKC (~3.0-3.5%), Bengaluru (~4.5-5.5%)
    corridor_base_yield = {
        "dubai_downtown": 6.8,
        "dubai_marina": 7.4,
        "mumbai_bkc": 3.2,
        "bengaluru_whitefield": 5.1,
    }

    # Base 3-year projected capital appreciation CAGR %
    corridor_base_cagr = {
        "dubai_downtown": 7.2,
        "dubai_marina": 6.5,
        "mumbai_bkc": 8.5,
        "bengaluru_whitefield": 9.2,
    }

    base_yield = np.array([corridor_base_yield[c] for c in corridors])
    base_cagr = np.array([corridor_base_cagr[c] for c in corridors])

    # Hedonic modifiers on rental yield:
    # Closer to metro = higher rental premium
    metro_prem = np.exp(-0.10 * dist_to_metro_km)
    # Smaller units (1-2 BHK) generally yield higher rental percentages than luxury 4-5 BHK
    size_penalty = np.exp(-0.00015 * areas_sqft)
    # Newer buildings yield higher tenant demand
    age_dep = np.exp(-0.012 * property_age)

    fundamental_yield = base_yield * (0.85 + 0.20 * metro_prem) * size_penalty * age_dep
    noise_yield = np.random.normal(1.0, 0.04, n_samples)
    actual_yield = np.clip(fundamental_yield * noise_yield, 2.0, 11.5)

    # Capital appreciation CAGR modifiers
    cagr_metro_prem = np.exp(-0.08 * dist_to_metro_km)
    actual_cagr = np.clip(base_cagr * (0.90 + 0.15 * cagr_metro_prem) * np.random.normal(1.0, 0.05, n_samples), 2.0, 15.0)

    df = pd.DataFrame({
        "area_sqft": areas_sqft,
        "bedrooms": bedrooms,
        "bathrooms": bathrooms,
        "property_age": property_age,
        "dist_to_metro_km": dist_to_metro_km,
        "floor_level": floor_level,
        "log_area": np.log(areas_sqft),
        "area_floor_interaction": areas_sqft * (1.0 + floor_level * 0.003),
        "is_dubai_downtown": (corridors == "dubai_downtown").astype(float),
        "is_dubai_marina": (corridors == "dubai_marina").astype(float),
        "is_mumbai_bkc": (corridors == "mumbai_bkc").astype(float),
        "rental_yield_pct": actual_yield,
        "cagr_3yr_pct": actual_cagr,
    })

    return df


def train_yield_engine():
    print("=" * 60)
    print("🚀 Teyrano Cross-Border Yield & Appreciation ML Engine")
    print("=" * 60)

    # 1. Synthesize Dataset
    print("\n[1/4] Generating Cross-Border Registry Rental Records...")
    df = generate_synthetic_yield_data(n_samples=3000)
    print(f"Generated {len(df)} transactions across Dubai, Mumbai, and Bengaluru corridors.")

    feature_cols = [
        "area_sqft",
        "bedrooms",
        "bathrooms",
        "property_age",
        "dist_to_metro_km",
        "floor_level",
        "log_area",
        "area_floor_interaction",
        "is_dubai_downtown",
        "is_dubai_marina",
        "is_mumbai_bkc",
    ]

    X = df[feature_cols]
    y_yield = df["rental_yield_pct"]
    y_cagr = df["cagr_3yr_pct"]

    X_train, X_test, y_train_y, y_test_y = train_test_split(X, y_yield, test_size=0.20, random_state=42)
    _, _, y_train_c, y_test_c = train_test_split(X, y_cagr, test_size=0.20, random_state=42)

    # 2. Train Quantile Regressors for Rental Yield
    print("\n[2/4] Training Quantile Regressors for Gross Rental Yield (q=0.10, 0.50, 0.90)...")
    models = {}
    for q in [0.10, 0.50, 0.90]:
        q_label = f"q_{int(q*100):02d}"
        print(f"  Training {q_label} (loss=quantile, alpha={q})...")
        reg = GradientBoostingRegressor(
            loss="quantile",
            alpha=q,
            n_estimators=100,
            max_depth=4,
            learning_rate=0.08,
            random_state=42,
        )
        reg.fit(X_train, y_train_y)
        models[q_label] = reg

    # 3. Train CAGR Appreciation Model
    print("\n[3/4] Training 3-Year Capital Appreciation Regressor...")
    cagr_reg = GradientBoostingRegressor(
        loss="squared_error",
        n_estimators=100,
        max_depth=4,
        learning_rate=0.08,
        random_state=42,
    )
    cagr_reg.fit(X_train, y_train_c)
    models["cagr_50"] = cagr_reg

    # 4. Evaluation
    print("\n[4/4] Evaluating Models on Out-of-Sample Test Set...")
    pred_mid = models["q_50"].predict(X_test)
    pred_low = models["q_10"].predict(X_test)
    pred_high = models["q_90"].predict(X_test)
    pred_cagr = models["cagr_50"].predict(X_test)

    mape = float(mean_absolute_percentage_error(y_test_y, pred_mid))
    rmse = float(np.sqrt(mean_squared_error(y_test_y, pred_mid)))
    coverage_80 = float(np.mean((y_test_y >= pred_low) & (y_test_y <= pred_high)))
    cagr_mape = float(mean_absolute_percentage_error(y_test_c, pred_cagr))

    metrics = {
        "model_name": "Teyrano Cross-Border Yield & Appreciation Quantile Engine",
        "sample_size": len(df),
        "test_size": len(X_test),
        "yield_mape": round(mape, 4),
        "yield_rmse_pct": round(rmse, 4),
        "interval_80pct_coverage": round(coverage_80, 4),
        "cagr_mape": round(cagr_mape, 4),
        "features": feature_cols,
    }

    print("\n" + json.dumps(metrics, indent=2))

    # Save artifacts
    artifacts_dir = os.path.join(os.path.dirname(__file__), "artifacts")
    os.makedirs(artifacts_dir, exist_ok=True)

    with open(os.path.join(artifacts_dir, "yield_quantile_10.pkl"), "wb") as f:
        pickle.dump(models["q_10"], f)
    with open(os.path.join(artifacts_dir, "yield_quantile_50.pkl"), "wb") as f:
        pickle.dump(models["q_50"], f)
    with open(os.path.join(artifacts_dir, "yield_quantile_90.pkl"), "wb") as f:
        pickle.dump(models["q_90"], f)
    with open(os.path.join(artifacts_dir, "cagr_quantile_50.pkl"), "wb") as f:
        pickle.dump(models["cagr_50"], f)

    with open(os.path.join(artifacts_dir, "yield_evaluation_metrics.json"), "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    print(f"\n✅ All artifacts successfully saved to {artifacts_dir}")


if __name__ == "__main__":
    train_yield_engine()
