# E-Commerce Sales Insights

An end-to-end data analytics and business intelligence project analyzing **113,270 e-commerce transactions** to uncover sales performance, shipping & fulfillment anomalies, discount impact, and product/regional profitability drivers. The workflow spans **Python** (data cleaning, statistical hypothesis testing, and root-cause analysis), **Microsoft Excel** (analysis-ready workbook & dashboard), and **Power BI** (interactive executive dashboard).

---

## Tech Stack

- **Python** (`pandas`, `numpy`, `matplotlib`, `seaborn`) — Data cleaning, feature engineering, shipping validation, ANOVA/correlation testing, and root-cause analysis
- **Microsoft Excel** — Structured analysis-ready dataset (`Ecommerce_Analysis_Ready.xlsx`) and Excel dashboarding
- **Power BI** — Interactive executive sales & profitability dashboard (`Powerbi_ e-Commerce.pbix`)

---

## Project Folder Structure

```text
E-Commerce-Final/
├── Data/
│   ├── Ecommerce_data.csv                     # Raw e-commerce transactions (113,270 rows, 21 columns)
│   └── Longitude&Latitude_data.csv            # Geographic coordinates for 52 states/regions
├── output/
│   └── Ecommerce Sales Dashboard.png          # Power BI / final dashboard preview
├── Solutions_done_by_KSR/
│   ├── Ecommerce_Sales_Insights_Analysis.ipynb # Full Python EDA, cleaning, & root-cause notebook
│   ├── Ecommerce_Analysis_Ready.xlsx          # Cleaned & feature-engineered dataset (33 columns)
│   ├── Ecommerce_Report.docx                  # Written business insights report
│   ├── Excel_dashboard.jpg                    # Excel dashboard preview
│   ├── Powerbi_ e-Commerce.pbix               # Interactive Power BI report file
│   └── Powerbi_ e-Commerce.pdf                # Exported Power BI dashboard PDF
├── Description.txt                            # Project brief
├── Problem statement .pdf                     # Original problem statement & task questions
├── .gitignore
└── README.md
```

---

## Workflow & Methodology

1. **Data Ingestion & Cleaning (Python)**
   - Loaded `Ecommerce_data.csv` (113,270 records, 21 columns) and `Longitude&Latitude_data.csv` (52 records, 4 columns).
   - Standardized column names, stripped whitespace from text fields, validated numeric types, and checked for missing values and duplicates.
   - Engineered validation and classification columns (expanding the dataset to **33 columns**), including `date_issue`, `shipping_date_status`, `date_difference`, `shipping_days_mismatch`, `mismatch_category`, `shipping_performance`, and `profit_status`.

2. **Exploratory & Root-Cause Analysis (Python)**
   - Audited shipping date consistency (`ship_date` vs. `order_date`) and compared calculated shipping duration against `days_for_shipment_real`.
   - Grouped transactions into discount bands and evaluated profit differences using ANOVA ($\eta^2$ effect size).
   - Performed category, regional, and product-level loss attribution, followed by correlation analysis on loss-making segments.
   - Exported the cleaned, enriched dataset to `Ecommerce_Analysis_Ready.xlsx`.

3. **Excel & Power BI Visualization**
   - Built an Excel dashboard (`Excel_dashboard.jpg`) from the processed workbook.
   - Developed an interactive Power BI dashboard (`Powerbi_ e-Commerce.pbix`, exported as `Powerbi_ e-Commerce.pdf` and `output/Ecommerce Sales Dashboard.png`) to track sales, profit, shipping performance, and geographic trends.

---

## Key Business Insights

- **Overall Loss Rate:** Out of 113,270 orders, **21,177 transactions (18.70%)** were loss-making.
- **Shipping Data Quality:** **48.58%** of records showed a mismatch between the calculated shipping duration (`ship_date - order_date`) and the recorded `days_for_shipment_real`.
- **Regional & Category Performance:**
  - **West** was the highest-profit region (**862,984.12** total profit).
  - **South** had the highest regional loss rate (**19.02%**).
  - **Technology** had the highest category loss rate (**18.90%**).
- **Central Region — Technology Deep Dive:**
  - Across **4,754** Central Technology transactions, **925 (19.46%)** were unprofitable, averaging **-125.55** profit per loss-making order compared to **55.45** for profitable orders.
  - Top loss-making products included **Logitech Gaming G510s Keyboard** (**-3,333.13** total loss across 24 records; 25% loss rate) and **Canon PC1080F Personal Copier** (**-873.31** total loss across 12 records).
- **Discount & Correlation Findings:**
  - Discount bands accounted for an ANOVA effect size ($\eta^2$) of **0.38%** of profit variation.
  - Within Central Technology, discount correlated positively with sales (**0.56**), but showed near-zero linear correlation with profit (**0.00**), indicating that losses are driven by product-level cost/pricing factors rather than discounting alone.

---

## How to Run / View the Project

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Shivalateral/E-Commerce-Sales-Insights.git
   cd E-Commerce-Sales-Insights
   ```
2. **Python Analysis:**
   - Open `Solutions_done_by_KSR/Ecommerce_Sales_Insights_Analysis.ipynb` in Jupyter Notebook or VS Code.
   - Update the CSV input paths to point to `./Data/Ecommerce_data.csv` and `./Data/Longitude&Latitude_data.csv` if re-running locally.
   - Required packages: `pandas`, `numpy`, `matplotlib`, `seaborn`, `openpyxl`.
3. **Excel & Power BI:**
   - Open `Solutions_done_by_KSR/Ecommerce_Analysis_Ready.xlsx` in Microsoft Excel.
   - Open `Solutions_done_by_KSR/Powerbi_ e-Commerce.pbix` in Power BI Desktop (or view the exported `Solutions_done_by_KSR/Powerbi_ e-Commerce.pdf`).

---

## Dashboard Preview

### Power BI Dashboard
![E-Commerce Sales Dashboard](output/Ecommerce%20Sales%20Dashboard.png)

### Excel Dashboard
![Excel Dashboard](Solutions_done_by_KSR/Excel_dashboard.jpg)
