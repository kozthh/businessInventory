import { Line } from "react-chartjs-2";
import "./chartSetup";

const MANILA_TIME_ZONE = "Asia/Manila";
const pesoFormat = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 2,
});

function parseReportDate(date) {
  return new Date(`${date}T12:00:00+08:00`);
}

function formatDate(date, options) {
  return new Intl.DateTimeFormat("en-PH", {
    ...options,
    timeZone: MANILA_TIME_ZONE,
  }).format(parseReportDate(date));
}

export default function SalesChart({ data }) {
  const styles = getComputedStyle(document.documentElement);
  const axisColor = styles.getPropertyValue("--chart-text").trim();
  const gridColor = styles.getPropertyValue("--chart-grid").trim();
  const salesColor = styles.getPropertyValue("--chart-sales").trim();
  const salesFill = styles.getPropertyValue("--chart-sales-fill").trim();
  const surfaceColor = styles.getPropertyValue("--surface").trim();
  const tooltipColor = styles.getPropertyValue("--chart-tooltip").trim();
  const tooltipText = styles.getPropertyValue("--chart-tooltip-text").trim();
  const totalSales = data.reduce((sum, point) => sum + Number(point.totalSales || 0), 0);
  const totalOrders = data.reduce((sum, point) => sum + Number(point.orders || 0), 0);
  const ariaSummary = `Daily sales from ${formatDate(data[0].date, { month: "long", day: "numeric" })} to ${formatDate(data[data.length - 1].date, { month: "long", day: "numeric" })}. ${pesoFormat.format(totalSales)} across ${totalOrders} orders.`;

  const chartData = {
    labels: data.map((point) => formatDate(point.date, { month: "short", day: "numeric" })),
    datasets: [
      {
        label: "Total sales",
        data: data.map((point) => Number(point.totalSales || 0)),
        borderColor: salesColor,
        backgroundColor: salesFill,
        pointBackgroundColor: salesColor,
        pointBorderColor: surfaceColor,
        pointBorderWidth: 2,
        pointRadius: 3,
        pointHoverRadius: 5,
        borderWidth: 2,
        fill: true,
        tension: 0.3,
      },
    ],
  };

  const options = {
    animation: false,
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: "index" },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: tooltipColor,
        titleColor: tooltipText,
        bodyColor: tooltipText,
        borderColor: gridColor,
        borderWidth: 1,
        callbacks: {
          title: (items) => formatDate(data[items[0].dataIndex].date, {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          }),
          label: (context) => `Sales: ${pesoFormat.format(context.parsed.y)}`,
          afterLabel: (context) => `Orders: ${Number(data[context.dataIndex].orders || 0)}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: axisColor, maxRotation: 0, autoSkip: true },
        border: { color: gridColor },
      },
      y: {
        beginAtZero: true,
        grid: { color: gridColor },
        ticks: {
          color: axisColor,
          callback: (value) => pesoFormat.format(Number(value)),
        },
        border: { display: false },
      },
    },
  };

  return (
    <div className="report-chart-canvas" role="img" aria-label={ariaSummary}>
      <Line data={chartData} options={options} aria-hidden="true" />
    </div>
  );
}
