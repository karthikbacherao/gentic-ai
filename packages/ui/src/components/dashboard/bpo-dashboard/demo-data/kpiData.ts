// Synthetic KPI data for BPO Dashboard demo

export const kpiData = [
  {
    key: 'aht',
    label: 'Average Handle Time',
    value: '00:03:45',
    target: '00:04:00',
    delta: '-6%',
    trend: 'down',
    sparkline: [240, 230, 220, 210, 200, 195, 205, 200, 190, 185, 180, 175],
  },
  {
    key: 'sla',
    label: 'SLA Adherence',
    value: '92%',
    target: '80/20 in 15s',
    delta: '+4%',
    trend: 'up',
    sparkline: [80, 82, 85, 87, 90, 91, 92, 93, 92, 91, 92, 92],
  },
  {
    key: 'csat',
    label: 'CSAT Score',
    value: '89%',
    target: '90%',
    delta: '-1%',
    trend: 'neutral',
    sparkline: [88, 89, 90, 91, 90, 89, 88, 89, 89, 90, 89, 89],
  },
  {
    key: 'fcr',
    label: 'First Contact Resolution',
    value: '83%',
    target: '85%',
    delta: '+2%',
    trend: 'up',
    sparkline: [80, 81, 82, 83, 84, 83, 82, 83, 84, 83, 83, 83],
  },
  {
    key: 'occupancy',
    label: 'Occupancy Rate',
    value: '78%',
    target: '85%',
    delta: '-7%',
    trend: 'down',
    sparkline: [80, 79, 78, 77, 76, 77, 78, 79, 78, 77, 78, 78],
  },
]; 