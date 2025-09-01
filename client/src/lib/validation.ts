export interface ValidationIssue {
  id: string;
  partNumber: string;
  issueType: string;
  severity: 'high' | 'medium' | 'low' | 'info';
  description: string;
  recommendation?: string;
}

export interface ValidationResults {
  confidenceScore: number;
  issuesCount: number;
  itemsValidated: number;
  issues: ValidationIssue[];
}

export function calculateConfidenceScore(issues: ValidationIssue[]): number {
  const totalIssues = issues.length;
  const highSeverityIssues = issues.filter(i => i.severity === 'high').length;
  const mediumSeverityIssues = issues.filter(i => i.severity === 'medium').length;
  
  // Base score starts at 100
  let score = 100;
  
  // Deduct points based on severity
  score -= highSeverityIssues * 15;
  score -= mediumSeverityIssues * 5;
  score -= (totalIssues - highSeverityIssues - mediumSeverityIssues) * 1;
  
  return Math.max(0, Math.min(100, score));
}

export function categorizeInventoryDormancy(daysSinceMovement: number): string {
  if (daysSinceMovement <= 30) return '0-30';
  if (daysSinceMovement <= 60) return '30-60';
  if (daysSinceMovement <= 90) return '60-90';
  if (daysSinceMovement <= 180) return '90-180';
  if (daysSinceMovement <= 365) return '180-365';
  return '365+';
}

export function detectAnomalies(forecastData: number[]): string[] {
  const anomalies: string[] = [];
  
  // Calculate coefficient of variation
  const mean = forecastData.reduce((sum, val) => sum + val, 0) / forecastData.length;
  const variance = forecastData.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / forecastData.length;
  const stdDev = Math.sqrt(variance);
  const cv = stdDev / mean;

  if (cv > 1.5) {
    anomalies.push('High volatility detected');
  }

  // Check for sudden spikes
  for (let i = 1; i < forecastData.length; i++) {
    if (forecastData[i-1] > 0 && forecastData[i] / forecastData[i-1] > 3) {
      anomalies.push(`Sudden spike detected in month ${i+1}`);
      break;
    }
  }

  return anomalies;
}
