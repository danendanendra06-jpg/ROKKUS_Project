"""
experiments.py – Eksperimen Feature Engineering & Model Forecasting
====================================================================
Capstone Asah 2026 | Tim A26-CS159

Membandingkan secara adil (pada split data yang sama):
1. Classification: Fitur Dasar vs Fitur + Feature Engineering (Macro F1)
2. Forecasting: Fitur Dasar vs Fitur + Feature Engineering (MAE, RMSE)
3. Forecasting: Perbandingan GBR, GBR-Regularized, Ridge, RandomForest vs Naive Baseline

Jalankan:
  cd ai/ml
  python src/experiments.py
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pandas as pd
import yaml
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import (
    GradientBoostingClassifier,
    GradientBoostingRegressor,
    RandomForestClassifier,
    RandomForestRegressor,
)
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import f1_score, mean_absolute_error, root_mean_squared_error
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OrdinalEncoder, StandardScaler

from src.preprocessing import run_preprocessing
from src.forecast import _load_data, _preprocess

BASE_FEATURES_NUM = ["stok_saat_ini", "batas_minimum", "barang_masuk", "barang_keluar"]
ENGINEERED_FEATURES_NUM = [
    "avg_keluar_7h",
    "days_of_cover",
    "rasio_stok",
    "total_masuk_7h",
    "total_keluar_7h",
]
CAT_FEATURES = ["kategori", "rasa"]


def _make_preprocessor(num_cols: list[str], cat_cols: list[str]) -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), num_cols),
            (
                "cat",
                OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1),
                cat_cols,
            ),
        ]
    )


def run_classification_fe_experiment(config_path: Path) -> pd.DataFrame:
    """Bandingkan Macro F1 classification dengan fitur dasar vs fitur + FE."""
    data = run_preprocessing(config_path)
    X_train, X_test = data["X_train"], data["X_test"]
    y_train, y_test = data["y_train"], data["y_test"]

    models = {
        "LogisticRegression": LogisticRegression(
            max_iter=1000, class_weight="balanced", random_state=42
        ),
        "RandomForest": RandomForestClassifier(
            n_estimators=100, class_weight="balanced", random_state=42
        ),
        "GradientBoosting": GradientBoostingClassifier(
            n_estimators=100, random_state=42
        ),
    }

    rows = []
    for feat_set_name, num_cols in [
        ("base_only", BASE_FEATURES_NUM),
        ("base_plus_fe", BASE_FEATURES_NUM + ENGINEERED_FEATURES_NUM),
    ]:
        cols = num_cols + CAT_FEATURES
        for model_name, clf in models.items():
            pipe = Pipeline(
                steps=[
                    ("prep", _make_preprocessor(num_cols, CAT_FEATURES)),
                    ("clf", clf),
                ]
            )
            pipe.fit(X_train[cols], y_train)
            preds = pipe.predict(X_test[cols])
            macro_f1 = f1_score(y_test, preds, average="macro", zero_division=0)
            rows.append(
                {
                    "task": "classification",
                    "feature_set": feat_set_name,
                    "model": model_name,
                    "macro_f1": round(float(macro_f1), 4),
                }
            )
    return pd.DataFrame(rows)


def run_forecasting_experiments(config_path: Path, horizon: int = 7) -> pd.DataFrame:
    """Bandingkan MAE & RMSE forecasting: fitur dasar vs FE dan beberapa model vs baseline."""
    with open(config_path, "r", encoding="utf-8") as f:
        cfg = yaml.safe_load(f)

    df_raw = _load_data()
    X, y, _ = _preprocess(df_raw, cfg, horizon=horizon)

    df_all = pd.concat([X, y], axis=1)
    date_col = cfg["data"]["kolom"]["tanggal"]
    unique_dates = sorted(df_all[date_col].dropna().unique())
    cutoff_idx = int(len(unique_dates) * (1 - cfg["split"]["test_size"]))
    cutoff_date = pd.Timestamp(unique_dates[cutoff_idx])
    train_mask = (df_all[date_col] < cutoff_date) & (df_all["target_date"] <= cutoff_date)
    test_mask = df_all[date_col] >= cutoff_date

    X_train, y_train = X[train_mask], y[train_mask]
    X_test, y_test = X[test_mask], y[test_mask]

    naive_preds = X_test["stok_saat_ini"].to_numpy(dtype=float)
    rows = [
        {
            "feature_set": "naive_baseline",
            "model": "NaiveBaseline(stok_saat_ini)",
            "mae": round(float(mean_absolute_error(y_test, naive_preds)), 4),
            "rmse": round(float(root_mean_squared_error(y_test, naive_preds)), 4),
        }
    ]

    # 1. Feature engineering comparison with GBR
    for feat_set_name, num_cols in [
        ("base_only", BASE_FEATURES_NUM),
        ("base_plus_fe", BASE_FEATURES_NUM + ENGINEERED_FEATURES_NUM),
    ]:
        cols = [c for c in num_cols + CAT_FEATURES if c in X_train.columns]
        num_used = [c for c in num_cols if c in X_train.columns]
        cat_used = [c for c in CAT_FEATURES if c in X_train.columns]
        pipe = Pipeline(
            steps=[
                ("prep", _make_preprocessor(num_used, cat_used)),
                (
                    "reg",
                    GradientBoostingRegressor(
                        n_estimators=100, learning_rate=0.1, max_depth=3, random_state=42
                    ),
                ),
            ]
        )
        pipe.fit(X_train[cols], y_train)
        preds = pipe.predict(X_test[cols])
        rows.append(
            {
                "feature_set": feat_set_name,
                "model": "GradientBoostingRegressor(default)",
                "mae": round(float(mean_absolute_error(y_test, preds)), 4),
                "rmse": round(float(root_mean_squared_error(y_test, preds)), 4),
            }
        )

    # 2. Alternative models on full features (base_plus_fe)
    full_num = [c for c in BASE_FEATURES_NUM + ENGINEERED_FEATURES_NUM if c in X_train.columns]
    full_cat = [c for c in CAT_FEATURES if c in X_train.columns]
    full_cols = full_num + full_cat

    alt_models = {
        "GradientBoostingRegressor(reg_d2)": GradientBoostingRegressor(
            n_estimators=80, learning_rate=0.05, max_depth=2, subsample=0.8, random_state=42
        ),
        "Ridge(alpha=10.0)": Ridge(alpha=10.0, random_state=42),
        "RandomForestRegressor(d4)": RandomForestRegressor(
            n_estimators=100, max_depth=4, random_state=42
        ),
    }

    for model_name, reg in alt_models.items():
        pipe = Pipeline(
            steps=[
                ("prep", _make_preprocessor(full_num, full_cat)),
                ("reg", reg),
            ]
        )
        pipe.fit(X_train[full_cols], y_train)
        preds = pipe.predict(X_test[full_cols])
        rows.append(
            {
                "feature_set": "base_plus_fe",
                "model": model_name,
                "mae": round(float(mean_absolute_error(y_test, preds)), 4),
                "rmse": round(float(root_mean_squared_error(y_test, preds)), 4),
            }
        )

    return pd.DataFrame(rows)


if __name__ == "__main__":
    ml_dir = Path(__file__).parent.parent
    cfg_path = ml_dir / "configs" / "config.yaml"

    clf_df = run_classification_fe_experiment(cfg_path)
    fc_df = run_forecasting_experiments(cfg_path, horizon=7)

    print("=== CLASSIFICATION FE EXPERIMENT ===")
    print(clf_df.to_string(index=False))
    print("\n=== FORECASTING EXPERIMENT (horizon=7) ===")
    print(fc_df.to_string(index=False))

    out_dir = ml_dir / "reports"
    out_dir.mkdir(parents=True, exist_ok=True)
    clf_df.to_csv(out_dir / "experiment_classification_fe.csv", index=False)
    fc_df.to_csv(out_dir / "experiment_forecasting.csv", index=False)
