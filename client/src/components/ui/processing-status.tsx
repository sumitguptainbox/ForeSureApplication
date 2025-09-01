import { CheckCircle, Loader2 } from "lucide-react";

interface ProcessingStatusProps {
  status: string;
}

const steps = [
  { id: 'uploading', label: 'Uploading Forecast...' },
  { id: 'parsing', label: 'Comparing with old Forecast Data...' },
  { id: 'validating_structure', label: 'Comparing with Disti Inventory...' },
  { id: 'historical_comparison', label: 'Comparing with POSC Data...' },
  { id: 'inventory_analysis', label: 'Comparing with Shipment Data...' },
  { id: 'anomaly_detection', label: 'Comparing with Backlog Data...' },
  { id: 'finalizing', label: 'Finalizing the Results...' },
];

export function ProcessingStatus({ status }: ProcessingStatusProps) {
  const currentStepIndex = steps.findIndex(step => step.id === status);

  return (
    <div className="bg-muted rounded-lg p-4">
      <h3 className="font-medium text-foreground mb-3">Processing Status</h3>
      <div className="space-y-3">
        {steps.map((step, index) => {
          const isCompleted = index < currentStepIndex || status === 'complete';
          const isCurrent = index === currentStepIndex && status !== 'complete';
          const isPending = index > currentStepIndex && status !== 'complete';

          return (
            <div key={step.id} className="flex items-center space-x-3" data-testid={`step-${step.id}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                isCompleted 
                  ? 'bg-accent text-accent-foreground' 
                  : isCurrent 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-muted-foreground text-white'
              }`}>
                {isCompleted ? (
                  <CheckCircle className="h-4 w-4" />
                ) : isCurrent ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  index + 1
                )}
              </div>
              <span className={`text-sm ${
                isCompleted || isCurrent ? 'text-foreground' : 'text-muted-foreground'
              }`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
