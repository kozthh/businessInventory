import { Bar } from "react-chartjs-2";
import "./chartSetup";

const pesoFormat = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 2,
});

export default function BestSellersChart({ data }) {
  const styles = getComputedStyle(document.documentElement);
  const axisColor = styles.getPropertyValue("--chart-text").trim();
  const gridColor = styles.getPropertyValue("--chart-grid").trim();
  const barColor = styles.getPropertyValue("--chart-sales").trim();
  const barHoverColor = styles.getPropertyValue("--chart-sales-hover").trim();
  const barRadius = parseFloat(styles.getPropertyValue("--radius-sm"));
  const tooltipColor = styles.getPropertyValue("--chart-tooltip").trim();
  const tooltipText = styles.getPropertyValue("--chart-tooltip-text").trim();
  const ariaSummary = `Best sellers by quantity sold: ${data
    .map((item) => `${item.name}, ${Number(item.qtySold || 0)} sold`)
    .join("; ")}.`;
  const chartData = {
    labels: data.map((item) => item.name),
    datasets: [
      {
        label: "Quantity sold",
        data: data.map((item) => Number(item.qtySold || 0)),
        backgroundColor: barColor,
        hoverBackgroundColor: barHoverColor,
        borderRadius: barRadius,
        maxBarThickness: 26,
      },
    ],
  };
  const options = {
    animation: false,
    indexAxis: "y",
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: tooltipColor,
        titleColor: tooltipText,
        bodyColor: tooltipText,
        borderColor: gridColor,
        borderWidth: 1,
        callbacks: {
          title: (items) => data[items[0].dataIndex].name,
          label: (context) => `Quantity sold: ${Number(data[context.dataIndex].qtySold || 0)}`,
          afterLabel: (context) => `Revenue: ${pesoFormat.format(Number(data[context.dataIndex].revenue || 0))}`,
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: { color: gridColor },
        ticks: { color: axisColor, precision: 0 },
        border: { display: false },
      },
      y: {
        grid: { display: false },
        ticks: { color: axisColor, autoSkip: false },
        border: { color: gridColor },
      },
    },
  };

  return (
    <div className="report-chart-canvas report-chart-canvas-bars" role="img" aria-label={ariaSummary}>
      <Bar data={chartData} options={options} aria-hidden="true" />
    </div>
  );
}
