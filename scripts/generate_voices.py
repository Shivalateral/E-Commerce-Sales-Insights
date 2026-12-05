import asyncio
import json
import re
from pathlib import Path

import edge_tts

REPO_ROOT = Path(__file__).resolve().parent.parent
TELEMETRY_PATH = REPO_ROOT / "web" / "src" / "data" / "telemetry.json"
VOICE_OUT_ROOT = REPO_ROOT / "web" / "public" / "assets" / "voice"

EN_PRIMARY_VOICE = "en-US-AndrewMultilingualNeural"
EN_FALLBACK_VOICE = "en-US-GuyNeural"
EN_RATE = "+2%"

TE_PRIMARY_VOICE = "te-IN-MohanNeural"
TE_RATE = "+0%"


def sanitize_speech(text: str) -> str:
    cleaned = text.replace("->", " to ").replace("//", " ")
    cleaned = re.sub(r"[*_`#]", "", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def fmt_money(amount: float, lang: str) -> str:
    abs_val = abs(amount)
    if lang == "te":
        prefix = "మైనస్ " if amount < 0 else ""
        if abs_val >= 1_000_000:
            return f"{prefix}{abs_val / 1_000_000:.2f} మిలియన్ డాలర్లు"
        if abs_val >= 1_000:
            return f"{prefix}{abs_val / 1_000:.1f} వేల డాలర్లు"
        return f"{prefix}{abs_val:.0f} డాలర్లు"

    prefix = "negative " if amount < 0 else ""
    if abs_val >= 1_000_000:
        return f"{prefix}{abs_val / 1_000_000:.2f} million dollars"
    if abs_val >= 1_000:
        return f"{prefix}{abs_val / 1_000:.1f} thousand dollars"
    return f"{prefix}{abs_val:.0f} dollars"


def fmt_count(count: int, lang: str) -> str:
    if lang == "te":
        if count >= 1_000_000:
            return f"{count / 1_000_000:.2f} మిలియన్"
        if count >= 1_000:
            return f"{count / 1_000:.1f} వేలు"
        return str(count)
    if count >= 1_000_000:
        return f"{count / 1_000_000:.2f} million"
    if count >= 1_000:
        return f"{count / 1_000:.1f} thousand"
    return str(count)


def build_scripts(telemetry: dict, lang: str) -> dict[str, str]:
    meta = telemetry["metadata"]
    kpis = telemetry["kpis"]
    breakdowns = telemetry["breakdowns"]
    insights = telemetry.get("autoInsights", [])

    top_cat = breakdowns["byCategory"][0]
    top_reg = max(breakdowns["byRegion"], key=lambda x: x["profit"])
    worst_cat = max(breakdowns["byCategory"], key=lambda x: x["lossRatePct"])
    worst_reg = max(breakdowns["byRegion"], key=lambda x: x["lossRatePct"])
    top_prod = breakdowns["topProducts"][0]
    worst_prod = breakdowns["bottomProducts"][0]

    if lang == "te":
        scripts = {
            "chapter_0": (
                f"నమస్కారం! కిస్తిపాటి శివ ప్రసాద్ రెడ్డి రూపొందించిన శివ అనలిటిక్స్ ఈ-కామర్స్ సేల్స్ ఇన్‌సైట్స్ "
                f"ఎగ్జిక్యూటివ్ బ్రీఫింగ్‌కు స్వాగతం. ఈ ప్లాట్‌ఫారమ్ {meta['datasetName']} డేటాసెట్ నుండి "
                f"{meta['rowCount']:,} లావాదేవీలను విశ్లేషిస్తుంది. మొత్తం ఆదాయం {fmt_money(kpis['totalSales'], 'te')} కాగా, "
                f"నికర లాభం {fmt_money(kpis['totalProfit'], 'te')} మరియు లాభ శాతం {kpis['profitMarginPct']} శాతంగా ఉంది. "
                f"సగటు ఆర్డర్ విలువ {fmt_money(kpis['averageOrderValue'], 'te')} గా నమోదైంది."
            ),
            "chapter_1": (
                f"లైవ్ అనలిటిక్స్ డెక్‌లో మీరు కేటగిరీ, ప్రాంతం మరియు సమయం ఆధారంగా ప్రతి చార్ట్‌ను రియల్ టైమ్‌లో ఫిల్టర్ చేయవచ్చు. "
                f"{top_cat['name']} విభాగం {fmt_money(top_cat['sales'], 'te')} అమ్మకాలతో {top_cat['marginPct']} శాతం మార్జిన్‌తో అగ్రస్థానంలో ఉంది. "
                f"ప్రాంతీయంగా {top_reg['name']} ప్రాంతం {fmt_money(top_reg['profit'], 'te')} లాభంతో ముందుంది."
            ),
            "chapter_2": (
                "పైథాన్ నుండి ఎక్సెల్ ఇంజనీరింగ్ దశలో, పాండాస్ మరియు నంపై ఉపయోగించి ముడి డేటాను శుభ్రపరిచాము. "
                "కాలమ్‌లను ప్రామాణీకరించి, షిప్పింగ్ తేదీల వ్యత్యాసాలను తనిఖీ చేసి, "
                "33 విశ్లేషణాత్మక కాలమ్‌లతో ఎక్సెల్ ఫైల్‌కు ఎగుమతి చేశాము."
            ),
            "chapter_3": (
                "తర్వాత మైక్రోసాఫ్ట్ ఎక్సెల్‌లో పివట్ టేబుల్స్ ద్వారా కీలక కేపీఐలను ధృవీకరించాము. "
                "అనంతరం పవర్ బిఐ స్టార్ స్కీమా మరియు కస్టమ్ డాక్స్ కొలతలతో ఇంటరాక్టివ్ రిపోర్టింగ్ మోడల్‌ను నిర్మించాము."
            ),
            "chapter_4": (
                "పవర్ బిఐ ఎగ్జిక్యూటివ్ షోకేస్‌లో మీరు పవర్ బిఐ మరియు ఎక్సెల్ డ్యాష్‌బోర్డ్ చిత్రాలను పూర్తి స్క్రీన్‌లో చూడవచ్చు. "
                "నెలవారీ ఆదాయ ధోరణులు మరియు లాభదాయక ఉత్పత్తులను ఇక్కడ సులభంగా పరిశీలించవచ్చు."
            ),
            "chapter_5": (
                f"చివరగా, డేటా నుండి వెలువడిన ప్రధాన వ్యూహాత్మక అంశాలను చూద్దాం. "
                f"మొత్తం ఆర్డర్లలో {kpis['lossRatePct']} శాతం నష్టాన్ని కలిగించే ఆర్డర్లు ఉన్నాయి, "
                f"ముఖ్యంగా {worst_reg['name']} ప్రాంతంలో {worst_reg['lossRatePct']} శాతం నష్ట రేటు కనిపించింది. "
                "డిస్కౌంట్ పరిమితులను నియంత్రించడం మరియు అధిక మార్జిన్ విభాగాలపై దృష్టి పెట్టడం ద్వారా లాభదాయకతను పెంచవచ్చు. "
                "శివ అనలిటిక్స్ తెలుగు ఎగ్జిక్యూటివ్ ఆడియో టూర్ విన్నందుకు ధన్యవాదాలు."
            ),
            "standup": (
                f"శుభోదయం! ఇది శివ అనలిటిక్స్ 60 సెకన్ల మార్నింగ్ సేల్స్ స్టాండప్. "
                f"మొత్తం ఆదాయం {fmt_money(kpis['totalSales'], 'te')} మరియు నికర లాభం {fmt_money(kpis['totalProfit'], 'te')}, "
                f"అనగా {kpis['profitMarginPct']} శాతం మార్జిన్. "
                f"{top_cat['name']} అత్యధిక ఆదాయాన్ని అందించగా, {top_reg['name']} ప్రాంతం లాభాలలో అగ్రస్థానంలో ఉంది. "
                f"ప్రధాన నష్ట కారణం {kpis['lossOrdersCount']:,} నష్టదాయక ఆర్డర్లు, "
                f"{worst_reg['name']} ప్రాంతంలో {worst_reg['lossRatePct']} శాతం నష్ట రేటు కనిపించింది. "
                "నేటి ప్రధాన చర్య: నష్టాలను తగ్గించేందుకు డిస్కౌంట్ మార్జిన్ గార్డ్‌రైల్స్ అమలు చేయండి. ధన్యవాదాలు!"
            ),
            "chip_revenue": (
                f"ఆదాయ వివరాల సారాంశం ఇదిగో. మొత్తం {fmt_count(kpis['totalOrders'], 'te')} ఆర్డర్ల ద్వారా "
                f"{fmt_money(kpis['totalSales'], 'te')} ఆదాయం లభించింది. "
                f"{top_cat['name']} విభాగం {fmt_money(top_cat['sales'], 'te')} తో అగ్రస్థానంలో ఉంది."
            ),
            "chip_performers": (
                f"అత్యుత్తమ పనితీరు కనబరిచిన విభాగాలు ఇవి. {top_reg['name']} ప్రాంతం {fmt_money(top_reg['profit'], 'te')} లాభంతో ముందుంది. "
                f"ఉత్పత్తులలో {top_prod['name']} అత్యధికంగా {fmt_money(top_prod['profit'], 'te')} లాభాన్ని అందించింది."
            ),
            "chip_margin": (
                f"మార్జిన్ ఆరోగ్య స్థితిని పరిశీలిద్దాం. నికర లాభ మార్జిన్ {kpis['profitMarginPct']} శాతంగా ఉంది. "
                f"అయితే {kpis['lossOrdersCount']:,} ఆర్డర్లు, అంటే {kpis['lossRatePct']} శాతం నష్టాలను నమోదు చేశాయి. "
                f"{worst_cat['name']} విభాగంలో {worst_cat['lossRatePct']} శాతం నష్ట రేటు ఉంది."
            ),
            "chip_strategy": (
                f"వ్యూహాత్మక వృద్ధి ప్రణాళిక ఇదిగో. నష్టదాయక ఆర్డర్లపై కనీస మార్జిన్ పరిమితిని అమలు చేయండి. "
                f"{top_reg['name']} ప్రాంతం మరియు {top_cat['name']} విభాగంలో పెట్టుబడులను పెంచండి."
            ),
        }
    else:
        top_three = insights[:3]
        insight_lines = " ".join(
            f"Insight {i + 1}: {ins['title']}. {ins['recommendation']}"
            for i, ins in enumerate(top_three)
        )
        top_action = (
            insights[0]["recommendation"]
            if insights
            else "Enforce margin-floor guardrails on discounted orders."
        )
        scripts = {
            "chapter_0": (
                f"Welcome to SHIVA ANALYTICS, the E-Commerce Sales Insights Executive Briefing by Kistipati Shiva Prasad Reddy. "
                f"This platform analyzes {meta['rowCount']:,} transactions from {meta['datasetName']}. "
                f"Across the portfolio, total revenue reached {fmt_money(kpis['totalSales'], 'en')}, "
                f"generating {fmt_money(kpis['totalProfit'], 'en')} in net profit at an {kpis['profitMarginPct']} percent profit margin. "
                f"Average order value stands at {fmt_money(kpis['averageOrderValue'], 'en')}, across {fmt_count(kpis['totalOrders'], 'en')} orders."
            ),
            "chapter_1": (
                f"Moving to the Live Analytics Deck, you can cross-filter every chart by category, region, and timeframe in real time. "
                f"{top_cat['name']} is the leading revenue category, contributing {fmt_money(top_cat['sales'], 'en')} "
                f"at a {top_cat['marginPct']} percent margin. "
                f"Regionally, {top_reg['name']} leads profitability with {fmt_money(top_reg['profit'], 'en')} in total profit."
            ),
            "chapter_2": (
                "In the Python to Excel engineering stage, raw transactional records were ingested using pandas and numpy. "
                "The pipeline standardized column schemas, validated shipping dates against order dates, "
                "flagged negative-margin transactions, and engineered 33 analytical features, "
                "then exported the cleaned dataset into a structured Excel workbook."
            ),
            "chapter_3": (
                "Next, Microsoft Excel served as the verification layer, validating pivot-table KPIs, regional rollups, and margin calculations. "
                "From there, the data was modeled into a Power BI Star Schema, linking order facts with customer, "
                "product, and geographic coordinates alongside custom DAX measures."
            ),
            "chapter_4": (
                "Here in the Power BI Executive Showcase, stakeholders can inspect high-resolution dashboard captures from both Power BI and Excel. "
                "Click any monitor frame to open the full-screen lightbox and examine monthly revenue trajectories, "
                "segment contributions, and top versus bottom profit products."
            ),
            "chapter_5": (
                f"Finally, let's review the top strategic insights extracted from the live telemetry. "
                f"{insight_lines} "
                "This concludes the SHIVA ANALYTICS Executive Audio Tour. Thank you for listening."
            ),
            "standup": (
                f"Good morning. Here is your 60-second SHIVA ANALYTICS Morning Sales Standup. "
                f"Portfolio revenue stands at {fmt_money(kpis['totalSales'], 'en')}, with {fmt_money(kpis['totalProfit'], 'en')} in net profit "
                f"and an {kpis['profitMarginPct']} percent margin. "
                f"Your number one revenue driver is {top_cat['name']} at {fmt_money(top_cat['sales'], 'en')}, "
                f"while {top_reg['name']} leads regional profit at {fmt_money(top_reg['profit'], 'en')}. "
                f"Your biggest margin leak is {kpis['lossOrdersCount']:,} loss-making orders, representing {kpis['lossRatePct']} percent of volume, "
                f"with {worst_reg['name']} showing the highest regional loss rate at {worst_reg['lossRatePct']} percent "
                f"and {worst_prod['name']} losing {fmt_money(worst_prod['profit'], 'en')}. "
                f"Number one action item for today: {top_action} Standup complete."
            ),
            "chip_revenue": (
                f"Here is your Revenue Story. Total revenue is {fmt_money(kpis['totalSales'], 'en')} across "
                f"{fmt_count(kpis['totalOrders'], 'en')} orders, with an average order value of {fmt_money(kpis['averageOrderValue'], 'en')}. "
                f"{top_cat['name']} drives the largest share at {fmt_money(top_cat['sales'], 'en')}."
            ),
            "chip_performers": (
                f"Let's spotlight your Top Performers. {top_reg['name']} is the highest-profit region at {fmt_money(top_reg['profit'], 'en')}. "
                f"At the SKU level, {top_prod['name']} leads all products with {fmt_money(top_prod['profit'], 'en')} in net profit."
            ),
            "chip_margin": (
                f"Reviewing Margin Health. Overall net profit margin is {kpis['profitMarginPct']} percent, "
                f"totaling {fmt_money(kpis['totalProfit'], 'en')}. "
                f"However, {kpis['lossRatePct']} percent of transactions, or {kpis['lossOrdersCount']:,} orders, are loss-making, "
                f"with {worst_cat['name']} carrying the highest category loss rate at {worst_cat['lossRatePct']} percent."
            ),
            "chip_strategy": (
                f"Here is the recommended Growth Strategy. First, protect margins on high-loss SKUs by enforcing automated discount floors. "
                f"Second, scale inventory and marketing spend in {top_reg['name']} and {top_cat['name']} "
                "where conversion and unit economics are strongest."
            ),
        }

    return {k: sanitize_speech(v) for k, v in scripts.items()}


async def synthesize_clip(
    text: str, voice: str, rate: str, out_path: Path, fallback_voice: str | None = None
) -> None:
    try:
        comm = edge_tts.Communicate(text, voice, rate=rate)
        await comm.save(str(out_path))
    except Exception:
        if not fallback_voice:
            raise
        comm = edge_tts.Communicate(text, fallback_voice, rate=rate)
        await comm.save(str(out_path))


async def generate_all() -> None:
    telemetry = json.loads(TELEMETRY_PATH.read_text(encoding="utf-8"))

    for lang, voice, rate, fallback in [
        ("en", EN_PRIMARY_VOICE, EN_RATE, EN_FALLBACK_VOICE),
        ("te", TE_PRIMARY_VOICE, TE_RATE, None),
    ]:
        out_dir = VOICE_OUT_ROOT / lang
        out_dir.mkdir(parents=True, exist_ok=True)
        scripts = build_scripts(telemetry, lang)

        for key, text in scripts.items():
            fpath = out_dir / f"{key}.mp3"
            await synthesize_clip(text, voice, rate, fpath, fallback)
            size = fpath.stat().st_size
            if size <= 10_240:
                raise RuntimeError(f"Generated audio {fpath} is unexpectedly small ({size} bytes)")
        print(f"Generated {len(scripts)} studio MP3s in {out_dir}")


if __name__ == "__main__":
    asyncio.run(generate_all())
