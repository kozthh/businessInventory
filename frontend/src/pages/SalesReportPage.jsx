import { useEffect, useMemo, useRef, useState } from "react";
import {
  getBestSellers,
  getSalesPerDay,
} from "../api/reportsApi";
import BestSellersChart from "../components/reports/BestSellersChart";
import DateRangePicker, { getLastSevenDays } from "../components/reports/DateRangePicker";
import ReportPanel from "../components/reports/ReportPanel";
import SalesChart from "../components/reports/SalesChart";
import "../components/reports/reports.css";

const pesoFormat = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 2,
});
const countFormat = new Intl.NumberFormat("en-PH");

function isEmptySales(data) {
  return !data.some((item) => Number(item.totalSales || 0) > 0 || Number(item.orders || 0) > 0);
}

function isEmptyBestSellers(data) {
  return !data.some((item) => Number(item.qtySold || 0) > 0);
}

function reportStatus(state, empty) {
  if (state.status !== "success") return state.status;
  return empty(state.data) ? "empty" : "success";
}

export default function SalesReportPage({
  onUnauthorized,
  darkMode: controlledDarkMode,
  onToggleDarkMode,
}) {
  const [range, setRange] = useState(getLastSevenDays);
  const [rangeValid, setRangeValid] = useState(true);
  const [sales, setSales] = useState({ status: "loading", data: [], error: "" });
  const [bestSellers, setBestSellers] = useState({ status: "loading", data: [], error: "" });
  const [salesRetry, setSalesRetry] = useState(0);
  const [bestSellersRetry, setBestSellersRetry] = useState(0);
  const [localDarkMode, setLocalDarkMode] = useState(() => (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)").matches
  ));
  const darkMode = controlledDarkMode ?? localDarkMode;
  const onUnauthorizedRef = useRef(onUnauthorized);
  const unauthorizedNotified = useRef(false);

  useEffect(() => {
    onUnauthorizedRef.current = onUnauthorized;
  }, [onUnauthorized]);

  useEffect(() => {
    if (!rangeValid) return undefined;
    const controller = new AbortController();
    setSales({ status: "loading", data: [], error: "" });
    getSalesPerDay(range.from, range.to, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setSales({
          status: "success",
          data: Array.isArray(data) ? data : [],
          error: "",
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setSales({
          status: "error",
          data: [],
          error: error instanceof Error ? error.message : "Unable to load daily sales. Please retry.",
        });
        if (error?.status === 401 && !unauthorizedNotified.current) {
          unauthorizedNotified.current = true;
          onUnauthorizedRef.current?.();
        }
      });
    return () => controller.abort();
  }, [range.from, range.to, rangeValid, salesRetry]);

  useEffect(() => {
    if (!rangeValid) return undefined;
    const controller = new AbortController();
    setBestSellers({ status: "loading", data: [], error: "" });
    getBestSellers(range.from, range.to, 5, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setBestSellers({
          status: "success",
          data: Array.isArray(data) ? data : [],
          error: "",
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setBestSellers({
          status: "error",
          data: [],
          error: error instanceof Error ? error.message : "Unable to load best sellers. Please retry.",
        });
        if (error?.status === 401 && !unauthorizedNotified.current) {
          unauthorizedNotified.current = true;
          onUnauthorizedRef.current?.();
        }
      });
    return () => controller.abort();
  }, [range.from, range.to, rangeValid, bestSellersRetry]);

  const summary = useMemo(() => {
    const totalSales = sales.data.reduce(
      (sum, point) => sum + Number(point.totalSales || 0),
      0,
    );
    const orders = sales.data.reduce(
      (sum, point) => sum + Number(point.orders || 0),
      0,
    );
    return {
      totalSales,
      orders,
      averageOrderValue: orders > 0 ? totalSales / orders : 0,
    };
  }, [sales.data]);
  const summaryUnavailable = !rangeValid || sales.status === "loading" || sales.status === "error";

  function updateRange(nextRange) {
    setRangeValid(Boolean(nextRange));
    if (nextRange) {
      setRange(nextRange);
    } else {
      setSales({ status: "loading", data: [], error: "" });
      setBestSellers({ status: "loading", data: [], error: "" });
    }
  }

  return (
    <section className={`sales-report-page${darkMode ? " sales-report-dark" : ""}`} aria-label="Sales reports">
      <div className="sales-report-inner">
        <header className="sales-report-header">
          <div>
            <p className="sales-report-eyebrow">BUSINESS OVERVIEW</p>
            <h1>Sales reports</h1>
            <p className="sales-report-subtitle">Track sales performance and your most popular products.</p>
          </div>
          {controlledDarkMode === undefined && (
            <button
              type="button"
              className="report-button report-theme-toggle"
              aria-pressed={darkMode}
              onClick={() => {
                if (onToggleDarkMode) onToggleDarkMode();
                else setLocalDarkMode((isDark) => !isDark);
              }}
            >
              <span aria-hidden="true">{darkMode ? "☀" : "◐"}</span>
              {darkMode ? "Light mode" : "Dark mode"}
            </button>
          )}
        </header>

        <DateRangePicker value={range} onChange={updateRange} />

        <section className="report-summary" aria-label="Sales summary">
          <article className="report-summary-card">
            <p>Total sales</p>
            <strong key={sales.status} className="report-summary-value">{summaryUnavailable ? "—" : pesoFormat.format(summary.totalSales)}</strong>
          </article>
          <article className="report-summary-card">
            <p>Orders</p>
            <strong key={sales.status} className="report-summary-value">{summaryUnavailable ? "—" : countFormat.format(summary.orders)}</strong>
          </article>
          <article className="report-summary-card">
            <p>Average order value</p>
            <strong key={sales.status} className="report-summary-value">{summaryUnavailable ? "—" : pesoFormat.format(summary.averageOrderValue)}</strong>
          </article>
        </section>

        {!rangeValid ? (
          <div className="report-range-warning" role="status">
            Correct the date range to load reports.
          </div>
        ) : (
          <div className="report-charts">
            <ReportPanel
              title="Sales over time"
              description="Daily sales and order volume for the selected period."
              status={reportStatus(sales, isEmptySales)}
              error={sales.error}
              onRetry={() => setSalesRetry((attempt) => attempt + 1)}
            >
              <SalesChart data={sales.data} />
            </ReportPanel>
            <ReportPanel
              title="Best sellers"
              description="Top five products ranked by quantity sold."
              status={reportStatus(bestSellers, isEmptyBestSellers)}
              error={bestSellers.error}
              onRetry={() => setBestSellersRetry((attempt) => attempt + 1)}
            >
              <BestSellersChart data={bestSellers.data} />
            </ReportPanel>
          </div>
        )}
      </div>
    </section>
  );
}
