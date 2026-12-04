import * as echarts from 'echarts/core';
import type { ECharts } from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);
export async function renderRevenueChart(
  element: HTMLElement,
  months: { label: string; value: number }[],
): Promise<() => void> {
  const chart: ECharts = echarts.getInstanceByDom(element) || echarts.init(element);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  chart.setOption({
    animation: !reduced,
    animationDuration: 500,
    tooltip: { trigger: 'axis', valueFormatter: (v: number) => '$' + v.toLocaleString() },
    grid: { left: 56, right: 12, top: 16, bottom: 28 },
    xAxis: {
      type: 'category',
      data: months.map((m) => m.label),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#56676c' },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLabel: { formatter: '${value}', color: '#56676c' },
      splitLine: { lineStyle: { color: '#ece6db' } },
    },
    series: [
      {
        type: 'bar',
        data: months.map((m) => m.value),
        itemStyle: { color: '#0e4f5c', borderRadius: [6, 6, 0, 0] },
        barMaxWidth: 36,
      },
    ],
  });
  const observer = new ResizeObserver(() => chart.resize());
  observer.observe(element);
  return () => {
    observer.disconnect();
    chart.dispose();
  };
}
