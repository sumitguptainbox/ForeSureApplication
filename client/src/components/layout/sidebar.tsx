import { Button } from "@/components/ui/button";
import { 
  Upload, 
  CheckCircle, 
  Package, 
  TrendingUp, 
  AlertTriangle, 
  FileDown,
  Download,
  FileSpreadsheet
} from "lucide-react";

interface SidebarProps {
  onDownloadSample: () => void;
}

export function Sidebar({ onDownloadSample }: SidebarProps) {
  return (
    <aside className="w-64 bg-card border-r border-border" data-testid="sidebar-navigation">
      <div className="h-full flex flex-col">
        <div className="p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Forecast Management</h2>
          <nav className="space-y-2">
            <a 
              href="#upload" 
              className="flex items-center space-x-3 px-3 py-2 rounded-md text-primary bg-primary/10 font-medium"
              data-testid="link-upload"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Forecast</span>
            </a>
            <a 
              href="#validation" 
              className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              data-testid="link-validation-results"
            >
              <CheckCircle className="h-4 w-4" />
              <span>Validation Results</span>
            </a>
            <a 
              href="#inventory" 
              className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              data-testid="link-inventory"
            >
              <Package className="h-4 w-4" />
              <span>Inventory Analysis</span>
            </a>
            <a 
              href="#comparison" 
              className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              data-testid="link-comparison"
            >
              <TrendingUp className="h-4 w-4" />
              <span>Historical Comparison</span>
            </a>
            <a 
              href="#anomalies" 
              className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              data-testid="link-anomalies"
            >
              <AlertTriangle className="h-4 w-4" />
              <span>AI Anomaly Detection</span>
            </a>
            <a 
              href="#reports" 
              className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              data-testid="link-reports"
            >
              <FileDown className="h-4 w-4" />
              <span>Download Reports</span>
            </a>
          </nav>
        </div>

        <div className="p-6 border-t border-border mt-auto">
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">Sample Data</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDownloadSample}
              className="w-full justify-start text-sm text-muted-foreground hover:text-accent transition-colors"
              data-testid="button-download-sample"
            >
              <Download className="h-4 w-4 mr-2" />
              Sample Forecast File
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-sm text-muted-foreground hover:text-accent transition-colors"
              data-testid="button-sample-report"
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Sample Report
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
}
