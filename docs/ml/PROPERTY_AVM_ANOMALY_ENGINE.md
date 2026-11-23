# Machine Learning Task: Cross-Border Automated Valuation Model (AVM) & Price Anomaly Detection Engine

## 1. Domain Problem Context
In cross-border real estate transactions (e.g. NRI/Expat investing in UAE or India), buyers are vulnerable to:
1. **Listing Price Inflation**: Asking prices artificially inflated by 15-30% above official government registry / land department transaction comparables.
2. **Under-the-Table / Black Money Valuation Anomalies**: Undeclared cash splits causing official deed prices to be severely below actual fair market value.
3. **Sparse & Volatile Micro-Market Spreads**: High divergence between luxury clusters, building ages, developer tiers, and seasonal currency fluctuations.

## 2. Objective
Build an ensemble Machine Learning service:
1. **AVM Regression Model**: Predicts the **Fair Market Price per Sq Ft** and provides a 90% confidence interval $(\hat{y}_{low}, \hat{y}_{high})$.
2. **Registry Anomaly Detector**: Scores transactions $[0.0, 1.0]$ on how anomalous the listing price is compared to recent authenticated registry records, flagging suspicious high-premium or high-discount risks.

---

## 3. Dataset & Feature Engineering

### Target Variable
- $y = \log(\text{price\_per\_sqft\_usd})$

### Engineered Feature Sets:
1. **Spatial & Geographic Features**:
   - `latitude`, `longitude`, `geohash_level_7` target encoded
   - Distance to nearest metro/transport hub (km)
   - Distance to prime international business district (DIFC / BKC)
2. **Property Attributes**:
   - `total_area_sqft`, `bedroom_count`, `bathroom_count`, `floor_number`, `view_type` (burj_view, sea_view, community_view)
   - `building_age_years`, `completion_status` (off_plan, ready)
   - `developer_tier` (Tier 1: Emaar/Sobha/Godrej, Tier 2, Tier 3)
3. **Temporal & Macro Features**:
   - `transaction_year`, `transaction_quarter`, `interest_rate_10y_yield`, `fx_rate_usd_aed`, `fx_rate_usd_inr`
4. **Registry Comparison Spread**:
   - $\text{price\_spread\_ratio} = \frac{\text{listing\_price}}{\text{median\_registry\_last\_90d}}$

---

## 4. Modeling Architecture

### Phase A: Gradient Boosted Trees (LightGBM / XGBoost)
- Loss: **Huber Loss** or **Quantile Regression** ($\alpha=0.05, 0.50, 0.95$) for asymmetric penalty against large outlier errors.
- Hyperparameter optimization with Optuna (learning rate: 0.03, colsample_bytree: 0.8, subsample: 0.8, num_leaves: 31-63).

### Phase B: Unsupervised Anomaly Detection (Isolation Forest + Autoencoder)
- Fit an **Isolation Forest** on normalized multi-dimensional residual vectors $(\hat{y} - y, \text{spread}, \text{volume\_density})$.
- Compute **Anomaly Probability Score** using Platt scaling / sigmoid normalization to $[0, 1]$.

---

## 5. Starter Code Architecture (`ml/avm_anomaly_model.py`)

```python
"""
Teyrano AVM & Price Anomaly Detection Engine
Run standalone or embed into pipeline.
"""
import numpy as np
import pandas as pd
from typing import Dict, Tuple, Any
from sklearn.model_selection import KFold
from sklearn.ensemble import IsolationForest
import lightgbm as lgb


class CrossBorderPropertyAVM:
    def __init__(self, random_state: int = 42):
        self.random_state = random_state
        self.models: Dict[str, lgb.Booster] = {}
        self.anomaly_detector = IsolationForest(
            contamination=0.05,
            random_state=random_state,
            n_estimators=150
        )
        self.feature_columns = [
            "area_sqft", "bedrooms", "bathrooms", "floor_level",
            "building_age", "dist_to_cbd_km", "developer_tier_encoded",
            "fx_usd_rate", "local_registry_median_sqft"
        ]

    def train(self, df: pd.DataFrame) -> Dict[str, float]:
        X = df[self.feature_columns]
        y = np.log1p(df["price_per_sqft_usd"])

        # Train 3 Quantile Models: 5% (lower), 50% (median estimate), 95% (upper)
        for alpha, name in [(0.05, "lower"), (0.50, "median"), (0.95, "upper")]:
            params = {
                "objective": "quantile",
                "alpha": alpha,
                "metric": "quantile",
                "learning_rate": 0.05,
                "num_leaves": 31,
                "feature_fraction": 0.8,
                "verbose": -1,
                "random_state": self.random_state
            }
            dtrain = lgb.Dataset(X, label=y)
            booster = lgb.train(params, dtrain, num_boost_round=300)
            self.models[name] = booster

        # Fit Anomaly Detector on normalized pricing spread residuals
        median_preds = np.expm1(self.models["median"].predict(X))
        actuals = df["price_per_sqft_usd"].values
        residual_spread = (actuals - median_preds) / (median_preds + 1e-5)
        anomaly_features = np.column_stack([
            residual_spread,
            df["area_sqft"].values / 1000.0,
            df["dist_to_cbd_km"].values
        ])
        self.anomaly_detector.fit(anomaly_features)

        # Calculate Training MAPE on Median
        mape = float(np.mean(np.abs(actuals - median_preds) / actuals) * 100)
        return {"median_mape_pct": round(mape, 2)}

    def predict_valuation_and_anomaly(
        self,
        features: Dict[str, float],
        asking_price_per_sqft_usd: float
    ) -> Dict[str, Any]:
        X_eval = pd.DataFrame([features])[self.feature_columns]

        p_low = float(np.expm1(self.models["lower"].predict(X_eval)[0]))
        p_med = float(np.expm1(self.models["median"].predict(X_eval)[0]))
        p_high = float(np.expm1(self.models["upper"].predict(X_eval)[0]))

        # Anomaly scoring
        residual_spread = (asking_price_per_sqft_usd - p_med) / (p_med + 1e-5)
        eval_vec = np.array([[residual_spread, features["area_sqft"] / 1000.0, features["dist_to_cbd_km"]]])
        raw_anomaly_score = -float(self.anomaly_detector.score_samples(eval_vec)[0])
        anomaly_score = float(1.0 / (1.0 + np.exp(-5.0 * (raw_anomaly_score - 0.5))))

        is_suspicious_premium = asking_price_per_sqft_usd > p_high
        is_suspicious_discount = asking_price_per_sqft_usd < p_low

        return {
            "estimated_fair_price_sqft_usd": round(p_med, 2),
            "confidence_band_90": {
                "lower_bound_usd": round(p_low, 2),
                "upper_bound_usd": round(p_high, 2)
            },
            "asking_price_per_sqft_usd": asking_price_per_sqft_usd,
            "anomaly_score": round(anomaly_score, 3),
            "is_anomaly": bool(anomaly_score > 0.65 or is_suspicious_premium or is_suspicious_discount),
            "anomaly_reason": (
                "Asking price is significantly above 95% registry confidence band"
                if is_suspicious_premium else
                "Asking price is suspiciously below 5% registry confidence band"
                if is_suspicious_discount else "Within expected registry variance"
            )
        }
```

---

## 6. Evaluation Deliverables & Metrics
1. **Median Absolute Percentage Error (MAPE)** target: $\le 6.5\%$ on holdout test registry transactions.
2. **Prediction Interval Coverage Probability (PICP)**: Ensure $\ge 88\%$ of true transaction prices fall inside $[p_{lower}, p_{upper}]$.
3. **False Positive Rate for Anomaly Detection**: $\le 4\%$ on verified, standard arm's-length registry sales.
