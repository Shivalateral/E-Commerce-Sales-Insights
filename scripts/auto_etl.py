import json
import os
import shutil
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd


REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = REPO_ROOT / "Data"
WEB_DIR = REPO_ROOT / "web"
TELEMETRY_PATH = WEB_DIR / "src" / "data" / "telemetry.json"
DASHBOARD_DEST_DIR = WEB_DIR / "public" / "assets" / "dashboards"

IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
EXCLUDED_SCAN_DIRS = {".git", "web", "node_modules", "__pycache__", ".venv", "venv"}


def find_primary_dataset() -> Path:
    preferred = DATA_DIR / "Ecommerce_data.csv"
    if preferred.exists():
        return preferred

    for folder in [DATA_DIR, REPO_ROOT / "output", REPO_ROOT / "Solutions_done_by_KSR"]:
        if not folder.exists():
            continue
        for ext in ("*.csv", "*.xlsx"):
            matches = sorted(folder.glob(ext))
            if matches:
                return matches[0]
    raise FileNotFoundError("No CSV or Excel dataset found in Data/, output/, or Solutions_done_by_KSR/.")


def load_dataframe(path: Path) -> pd.DataFrame:
    if path.suffix.lower() in {".xlsx", ".xls"}:
        return pd.read_excel(path)
    for enc in ("cp1252", "utf-8", "latin1"):
        try:
            return pd.read_csv(path, encoding=enc)
        except UnicodeDecodeError:
            continue
    return pd.read_csv(path, encoding="utf-8", errors="replace")


def extract_notebook_snippets() -> list[dict]:
    snippets: list[dict] = []
    notebooks = list(REPO_ROOT.rglob("*.ipynb"))
    notebooks = [nb for nb in notebooks if not any(part in EXCLUDED_SCAN_DIRS for part in nb.parts)]
    if not notebooks:
        return snippets

    nb_path = notebooks[0]
    try:
        nb = json.loads(nb_path.read_text(encoding="utf-8"))
    except Exception:
        return snippets

    keywords = [
        ("Data Cleaning & Standardization", "Standardize column names, strip whitespace, and validate numeric/date types", ["df.columns", "str.strip()", "to_datetime"]),
        ("Shipping Duration & Anomaly Audit", "Detect invalid shipping dates and compare calculated vs. recorded shipping days", ["shipping_days_mismatch", "shipping_performance", "date_difference"]),
        ("Profitability & Loss Segmentation", "Identify loss-making orders and segment profitability across discount bands", ["loss_orders", "profit_status", "discount"]),
        ("Central Technology Root-Cause Analysis", "Isolate high-loss product drivers and compute correlation matrix", ["central_technology", "central_technology_corr"]),
        ("Excel Export Pipeline", "Export cleaned and feature-engineered 33-column dataset to Excel", ["to_excel", "Ecommerce_Analysis_Ready.xlsx"]),
    ]

    cells = nb.get("cells", [])
    for title, summary, markers in keywords:
        matched_blocks: list[str] = []
        for cell in cells:
            if cell.get("cell_type") != "code":
                continue
            src = "".join(cell.get("source", [])).strip()
            if not src:
                continue
            if any(m in src for m in markers):
                matched_blocks.append(src)
                if len(matched_blocks) >= 2:
                    break
        if matched_blocks:
            combined = "\n\n".join(matched_blocks)
            if len(combined) > 1400:
                combined = combined[:1400].rstrip() + "\n# ..."
            snippets.append({
                "title": title,
                "summary": summary,
                "sourceFile": str(nb_path.relative_to(REPO_ROOT)).replace("\\", "/"),
                "code": combined,
            })
    return snippets


def copy_dashboard_screenshots() -> list[dict]:
    DASHBOARD_DEST_DIR.mkdir(parents=True, exist_ok=True)
    dashboards: list[dict] = []
    seen_names: set[str] = set()

    for root, dirs, files in os.walk(REPO_ROOT):
        dirs[:] = [d for d in dirs if d not in EXCLUDED_SCAN_DIRS]
        for fname in sorted(files):
            fpath = Path(root) / fname
            if fpath.suffix.lower() not in IMAGE_EXTENSIONS:
                continue
            safe_name = fname.replace(" ", "_")
            if safe_name in seen_names:
                safe_name = f"{fpath.parent.name}_{safe_name}"
            seen_names.add(safe_name)

            dest = DASHBOARD_DEST_DIR / safe_name
            shutil.copy2(fpath, dest)

            pretty_title = fpath.stem.replace("_", " ").replace("-", " ").strip().title()
            dashboards.append({
                "title": pretty_title,
                "filename": safe_name,
                "path": f"./assets/dashboards/{safe_name}",
                "source": str(fpath.relative_to(REPO_ROOT)).replace("\\", "/"),
            })
    return dashboards


def build_telemetry() -> dict:
    dataset_path = find_primary_dataset()
    df = load_dataframe(dataset_path)

    df.columns = df.columns.astype(str).str.strip().str.lower().str.replace(" ", "_")
    for col in df.select_dtypes(include="object").columns:
        df[col] = df[col].astype(str).str.strip()

    numeric_cols = [
        "sales_per_order",
        "profit_per_order",
        "order_quantity",
        "order_item_discount",
        "days_for_shipment_scheduled",
        "days_for_shipment_real",
    ]
    for col in numeric_cols:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0.0)

    if "order_date" in df.columns:
        df["order_dt"] = pd.to_datetime(df["order_date"], dayfirst=True, format="mixed", errors="coerce")
    else:
        df["order_dt"] = pd.NaT

    df["period"] = df["order_dt"].dt.to_period("M").astype(str)
    df.loc[df["order_dt"].isna(), "period"] = "Unknown"
    df["is_loss"] = (df["profit_per_order"] < 0).astype(int)

    total_sales = float(df["sales_per_order"].sum())
    total_profit = float(df["profit_per_order"].sum())
    total_quantity = int(df["order_quantity"].sum()) if "order_quantity" in df.columns else int(len(df))
    total_transactions = int(len(df))
    total_orders = int(df["order_id"].nunique()) if "order_id" in df.columns else total_transactions
    aov = total_sales / total_orders if total_orders > 0 else 0.0
    profit_margin_pct = (total_profit / total_sales * 100.0) if total_sales > 0 else 0.0
    loss_count = int(df["is_loss"].sum())
    loss_rate_pct = (loss_count / total_transactions * 100.0) if total_transactions > 0 else 0.0

    ts_df = (
        df[df["period"] != "Unknown"]
        .groupby("period", as_index=False)
        .agg(
            sales=("sales_per_order", "sum"),
            profit=("profit_per_order", "sum"),
            orders=("order_id", "nunique") if "order_id" in df.columns else ("sales_per_order", "count"),
            transactions=("sales_per_order", "count"),
        )
        .sort_values("period")
    )
    time_series = []
    for _, row in ts_df.iterrows():
        s = float(row["sales"])
        p = float(row["profit"])
        dt_obj = datetime.strptime(row["period"], "%Y-%m")
        time_series.append({
            "period": row["period"],
            "label": dt_obj.strftime("%b %Y"),
            "sales": round(s, 2),
            "profit": round(p, 2),
            "orders": int(row["orders"]),
            "transactions": int(row["transactions"]),
            "marginPct": round((p / s * 100.0) if s > 0 else 0.0, 2),
        })

    def group_breakdown(col_name: str) -> list[dict]:
        if col_name not in df.columns:
            return []
        grp = (
            df.groupby(col_name, as_index=False)
            .agg(
                sales=("sales_per_order", "sum"),
                profit=("profit_per_order", "sum"),
                orders=("order_id", "nunique") if "order_id" in df.columns else ("sales_per_order", "count"),
                transactions=("sales_per_order", "count"),
                quantity=("order_quantity", "sum") if "order_quantity" in df.columns else ("sales_per_order", "count"),
                losses=("is_loss", "sum"),
            )
            .sort_values("sales", ascending=False)
        )
        items = []
        for _, r in grp.iterrows():
            s = float(r["sales"])
            p = float(r["profit"])
            tx = int(r["transactions"])
            items.append({
                "name": str(r[col_name]),
                "sales": round(s, 2),
                "profit": round(p, 2),
                "orders": int(r["orders"]),
                "transactions": tx,
                "quantity": int(r["quantity"]),
                "marginPct": round((p / s * 100.0) if s > 0 else 0.0, 2),
                "lossRatePct": round((int(r["losses"]) / tx * 100.0) if tx > 0 else 0.0, 2),
            })
        return items

    by_category = group_breakdown("category_name")
    by_region = group_breakdown("customer_region")
    by_segment = group_breakdown("customer_segment")
    by_shipping = group_breakdown("shipping_type")
    by_delivery = group_breakdown("delivery_status")

    prod_df = (
        df.groupby(["product_name", "category_name"], as_index=False)
        .agg(
            sales=("sales_per_order", "sum"),
            profit=("profit_per_order", "sum"),
            transactions=("sales_per_order", "count"),
            losses=("is_loss", "sum"),
        )
    )
    top_products = [
        {
            "name": str(r["product_name"]),
            "category": str(r["category_name"]),
            "sales": round(float(r["sales"]), 2),
            "profit": round(float(r["profit"]), 2),
            "transactions": int(r["transactions"]),
        }
        for _, r in prod_df.sort_values("profit", ascending=False).head(8).iterrows()
    ]
    bottom_products = [
        {
            "name": str(r["product_name"]),
            "category": str(r["category_name"]),
            "sales": round(float(r["sales"]), 2),
            "profit": round(float(r["profit"]), 2),
            "transactions": int(r["transactions"]),
            "lossRatePct": round((int(r["losses"]) / int(r["transactions"]) * 100.0) if int(r["transactions"]) > 0 else 0.0, 2),
        }
        for _, r in prod_df.sort_values("profit", ascending=True).head(8).iterrows()
    ]

    cube_cols = ["period", "category_name", "customer_region", "customer_segment"]
    cube_df = (
        df[df["period"] != "Unknown"]
        .groupby(cube_cols, as_index=False)
        .agg(
            sales=("sales_per_order", "sum"),
            profit=("profit_per_order", "sum"),
            transactions=("sales_per_order", "count"),
            quantity=("order_quantity", "sum"),
            losses=("is_loss", "sum"),
        )
    )
    cube = [
        {
            "period": str(r["period"]),
            "category": str(r["category_name"]),
            "region": str(r["customer_region"]),
            "segment": str(r["customer_segment"]),
            "sales": round(float(r["sales"]), 2),
            "profit": round(float(r["profit"]), 2),
            "transactions": int(r["transactions"]),
            "quantity": int(r["quantity"]),
            "losses": int(r["losses"]),
        }
        for _, r in cube_df.iterrows()
    ]

    sample_df = df.sort_values("sales_per_order", ascending=False).head(500)
    records = []
    for _, r in sample_df.iterrows():
        cust_name = f"{r.get('customer_first_name', '')} {r.get('customer_last_name', '')}".strip()
        records.append({
            "orderId": str(r.get("order_id", "")),
            "orderDate": r["order_dt"].strftime("%Y-%m-%d") if pd.notna(r["order_dt"]) else str(r.get("order_date", "")),
            "period": str(r["period"]),
            "customer": cust_name or str(r.get("customer_id", "")),
            "segment": str(r.get("customer_segment", "")),
            "region": str(r.get("customer_region", "")),
            "state": str(r.get("customer_state", "")),
            "category": str(r.get("category_name", "")),
            "product": str(r.get("product_name", "")),
            "shippingType": str(r.get("shipping_type", "")),
            "deliveryStatus": str(r.get("delivery_status", "")),
            "quantity": int(r.get("order_quantity", 1)),
            "discount": round(float(r.get("order_item_discount", 0.0)), 2),
            "sales": round(float(r.get("sales_per_order", 0.0)), 2),
            "profit": round(float(r.get("profit_per_order", 0.0)), 2),
        })

    top_cat = by_category[0]
    top_margin_cat = max(by_category, key=lambda x: x["marginPct"])
    highest_loss_cat = max(by_category, key=lambda x: x["lossRatePct"])
    top_reg_profit = max(by_region, key=lambda x: x["profit"])
    highest_loss_reg = max(by_region, key=lambda x: x["lossRatePct"])
    top_prod = top_products[0]
    worst_prod = bottom_products[0]
    top_seg = by_segment[0]

    alerts = [
        {
            "id": "cat-leak",
            "title": f"{highest_loss_cat['name']} Loss Concentration",
            "metric": f"{highest_loss_cat['lossRatePct']:.2f}% loss rate",
            "detail": f"{highest_loss_cat['name']} carries the highest category loss rate across {highest_loss_cat['transactions']:,} transactions.",
            "fix": "Enforce a minimum 8% margin floor on promotional discounts.",
        },
        {
            "id": "reg-leak",
            "title": f"{highest_loss_reg['name']} Territory Margin Drag",
            "metric": f"{highest_loss_reg['lossRatePct']:.2f}% loss rate",
            "detail": f"{highest_loss_reg['name']} posts {highest_loss_reg['lossRatePct']:.2f}% unprofitable orders despite ${highest_loss_reg['sales']:,.0f} in sales.",
            "fix": "Audit carrier shipping SLAs and regional discounting rules.",
        },
        {
            "id": "sku-leak",
            "title": f"SKU Bleed: {worst_prod['name']}",
            "metric": f"${worst_prod['profit']:,.0f}",
            "detail": f"Top loss-making product with {worst_prod['lossRatePct']:.2f}% unprofitable transactions.",
            "fix": "Renegotiate unit cost or bundle with high-margin accessories.",
        },
    ]

    opportunities = [
        {
            "id": "opp-cat",
            "title": f"Scale {top_margin_cat['name']}",
            "metric": f"{top_margin_cat['marginPct']:.2f}% margin",
            "detail": f"Generates ${top_margin_cat['profit']:,.0f} profit with strong unit economics.",
        },
        {
            "id": "opp-reg",
            "title": f"Expand {top_reg_profit['name']} Market",
            "metric": f"${top_reg_profit['profit']:,.0f} profit",
            "detail": f"Highest net profit territory across {top_reg_profit['orders']:,} orders.",
        },
        {
            "id": "opp-seg",
            "title": f"Retain {top_seg['name']} Segment",
            "metric": f"${top_seg['sales']:,.0f} sales",
            "detail": f"Primary revenue anchor delivering {top_seg['marginPct']:.2f}% net margin.",
        },
    ]

    auto_insights = [
        {
            "id": "revenue-leader",
            "tag": "CATEGORY LEADER",
            "title": f"{top_cat['name']} Drives Highest Revenue",
            "metric": f"${top_cat['sales']:,.0f}",
            "detail": f"{top_cat['name']} leads all categories with ${top_cat['sales']:,.2f} in total sales and a {top_cat['marginPct']:.2f}% profit margin across {top_cat['transactions']:,} transactions.",
            "recommendation": "Protect inventory availability and bundle high-margin accessories with top-moving SKUs.",
        },
        {
            "id": "regional-profit",
            "tag": "REGIONAL PERFORMANCE",
            "title": f"{top_reg_profit['name']} Leads Profit; {highest_loss_reg['name']} Shows Highest Loss Rate",
            "metric": f"${top_reg_profit['profit']:,.0f}",
            "detail": f"The {top_reg_profit['name']} region generated ${top_reg_profit['profit']:,.2f} in total profit, while {highest_loss_reg['name']} recorded the highest regional loss rate at {highest_loss_reg['lossRatePct']:.2f}%.",
            "recommendation": "Audit regional fulfillment costs and discount thresholds in high-loss territories.",
        },
        {
            "id": "loss-exposure",
            "tag": "MARGIN RISK",
            "title": f"{loss_rate_pct:.2f}% of Transactions Are Loss-Making",
            "metric": f"{loss_count:,} orders",
            "detail": f"Across {total_transactions:,} records, {loss_count:,} transactions ({loss_rate_pct:.2f}%) resulted in negative profit, with {highest_loss_cat['name']} exhibiting the highest category loss rate ({highest_loss_cat['lossRatePct']:.2f}%).",
            "recommendation": "Introduce automated margin-floor alerts before applying steep promotional discounts.",
        },
        {
            "id": "product-spread",
            "tag": "SKU EXTREMES",
            "title": "Sharp Divergence Between Top & Bottom Profit SKUs",
            "metric": f"${top_prod['profit']:,.0f} vs ${worst_prod['profit']:,.0f}",
            "detail": f"{top_prod['name']} is the #1 profit contributor (${top_prod['profit']:,.2f}), whereas {worst_prod['name']} recorded the steepest cumulative loss (${worst_prod['profit']:,.2f}).",
            "recommendation": "Reprice or renegotiate supplier costs on chronic loss-making SKUs.",
        },
        {
            "id": "segment-mix",
            "tag": "CUSTOMER SEGMENT",
            "title": f"{top_seg['name']} Segment Anchors Order Volume",
            "metric": f"{top_seg['transactions']:,} tx",
            "detail": f"The {top_seg['name']} segment accounts for ${top_seg['sales']:,.2f} in sales at a {top_seg['marginPct']:.2f}% margin, providing the primary revenue backbone.",
            "recommendation": "Deploy targeted retention and repeat-purchase campaigns for high-LTV segment accounts.",
        },
    ]

    dashboards = copy_dashboard_screenshots()
    code_snippets = extract_notebook_snippets()

    valid_dates = df["order_dt"].dropna()
    date_start = valid_dates.min().strftime("%Y-%m-%d") if not valid_dates.empty else "N/A"
    date_end = valid_dates.max().strftime("%Y-%m-%d") if not valid_dates.empty else "N/A"

    return {
        "metadata": {
            "projectTitle": "E-Commerce Sales Insights",
            "author": "Kistipati Shiva Prasad Reddy",
            "datasetName": dataset_path.name,
            "rowCount": total_transactions,
            "columnCount": int(df.shape[1] - 2),
            "uniqueCustomers": int(df["customer_id"].nunique()) if "customer_id" in df.columns else 0,
            "uniqueProducts": int(df["product_name"].nunique()) if "product_name" in df.columns else 0,
            "uniqueStates": int(df["customer_state"].nunique()) if "customer_state" in df.columns else 0,
            "dateRange": {"start": date_start, "end": date_end},
            "lastSynced": datetime.now(timezone.utc).isoformat(),
        },
        "kpis": {
            "totalSales": round(total_sales, 2),
            "totalOrders": total_orders,
            "totalTransactions": total_transactions,
            "totalProfit": round(total_profit, 2),
            "totalQuantity": total_quantity,
            "averageOrderValue": round(aov, 2),
            "profitMarginPct": round(profit_margin_pct, 2),
            "lossRatePct": round(loss_rate_pct, 2),
            "lossOrdersCount": loss_count,
        },
        "timeSeries": time_series,
        "breakdowns": {
            "byCategory": by_category,
            "byRegion": by_region,
            "bySegment": by_segment,
            "byShippingType": by_shipping,
            "byDeliveryStatus": by_delivery,
            "topProducts": top_products,
            "bottomProducts": bottom_products,
        },
        "cube": cube,
        "records": records,
        "alerts": alerts,
        "opportunities": opportunities,
        "autoInsights": auto_insights,
        "codeSnippets": code_snippets,
        "dashboards": dashboards,
    }


def main() -> None:
    TELEMETRY_PATH.parent.mkdir(parents=True, exist_ok=True)
    telemetry = build_telemetry()
    TELEMETRY_PATH.write_text(json.dumps(telemetry, indent=2), encoding="utf-8")
    print(f"Synced telemetry.json -> {TELEMETRY_PATH}")
    print(
        f"Rows: {telemetry['metadata']['rowCount']:,} | "
        f"Sales: ${telemetry['kpis']['totalSales']:,.2f} | "
        f"Profit: ${telemetry['kpis']['totalProfit']:,.2f} | "
        f"Margin: {telemetry['kpis']['profitMarginPct']}%"
    )


if __name__ == "__main__":
    main()
